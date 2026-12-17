import { strict as assert } from 'node:assert'
import { execFileSync } from 'node:child_process'
import {
  copyFileSync,
  lstatSync,
  mkdirSync,
  readFileSync,
  readdirSync,
  renameSync,
  unlinkSync,
  writeFileSync,
} from 'node:fs'
import { join } from 'node:path'
import sharp from 'sharp'
import { mediaRoot, publication, publicationStats } from '../lib/publication'

const manifest = 'published/journal.json'
const destination = 'public' + mediaRoot
const read = (file: string) => JSON.parse(readFileSync(file, 'utf8'))

function checkFile(path: string) {
  const stat = lstatSync(path)
  assert(stat.isFile() && stat.size > 0, 'Missing or invalid media file ' + path)
}

async function checkDerivative(path: string) {
  checkFile(path)
  if (path.endsWith('.webp')) {
    const meta = await sharp(path).metadata()
    assert(
      meta.format === 'webp' && !meta.exif && !meta.iptc && !meta.xmp,
      'Review metadata in ' + path,
    )
    return
  }
  const probe = execFileSync(
    process.env.FFPROBE_PATH || 'ffprobe',
    [
      '-v',
      'error',
      '-protocol_whitelist',
      'file',
      '-f',
      'mov',
      '-of',
      'json',
      '-show_entries',
      'stream=codec_type:format_tags:stream_tags:chapter=id',
      path,
    ],
    { windowsHide: true, encoding: 'utf8' },
  )
  const info = JSON.parse(probe)
  const safeTags = new Set([
    'major_brand',
    'minor_version',
    'compatible_brands',
    'encoder',
    'language',
    'handler_name',
  ])
  assert(!info.chapters?.length && info.streams.length > 0, 'Review tracks in ' + path)
  for (const item of [info.format, ...info.streams]) {
    if (item.codec_type)
      assert(['video', 'audio'].includes(item.codec_type), 'Review stream in ' + path)
    for (const tag of Object.keys(item.tags || {}))
      assert(safeTags.has(tag), 'Review ' + tag + ' in ' + path)
  }
}

// The build checks only committed public files. It never reads the editor.
function checkRelease() {
  const raw = read(manifest)
  const { site, files } = publication(raw)
  assert.deepEqual(JSON.parse(JSON.stringify(site)), raw, 'Regenerate the public journal')
  assert.deepEqual(new Set(readdirSync(destination)), files, 'Media and public journal differ')
  for (const name of files) checkFile(join(destination, name))
  console.log('Published journal:', publicationStats(site, files.size))
}

async function exportJournal() {
  const { site, files } = publication(read('.local/journal.json').content)
  const source = (file: string) => join('.local/derived', file)
  for (const name of files) await checkDerivative(source(name))

  mkdirSync('published', { recursive: true })
  mkdirSync(destination, { recursive: true })
  assert(lstatSync(destination).isDirectory())
  const old = readdirSync(destination)
  if (old.length) {
    const previous = publication(read(manifest)).files
    for (const name of old) {
      assert(previous.has(name), 'Unexpected file in public journal directory: ' + name)
      checkFile(join(destination, name))
    }
  }
  for (const name of files) copyFileSync(source(name), join(destination, name))
  writeFileSync(manifest + '.tmp', JSON.stringify(site, null, 2) + '\n')
  renameSync(manifest + '.tmp', manifest)
  // Prune only prior release copies. Never touch the editor or source files.
  for (const name of old) if (!files.has(name)) unlinkSync(join(destination, name))
}

async function main() {
  if (process.argv[2] === '--export') await exportJournal()
  checkRelease()
}
main().catch((error) => {
  console.error(error.message)
  process.exitCode = 1
})
