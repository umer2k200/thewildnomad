// Reconcile existing private derivatives with moved folders without re-encoding the trip.
import { randomUUID } from 'node:crypto'
import { readFile, readdir, writeFile, open, rename, unlink } from 'node:fs/promises'
import { basename, dirname, join } from 'node:path'
import { siteSchema, type Media, type Ride } from '../lib/model'
import { galleryChapter, hasTimeline } from '../lib/trip-timeline'
import { fileKey, prepareFrame, sha, uprightKey } from './timeline-media'

async function organize(ride: Ride) {
  const folder = ride.folderName
  if (!folder || basename(folder) !== folder) throw Error('Check the trip folder name')
  const root = join('.local/inbox/trips', folder)
  const files = (await readdir(root, { recursive: true }))
    .filter((name) => /\.(jpe?g|heic|dng|webp|mov|mp4|png)$/i.test(name))
    .sort((a, b) => a.localeCompare(b, undefined, { numeric: true }))
  const items = ride.chapters.flatMap((c) => c.media)
  const used = new Set<string>()
  const groups = new Map<string, Media[]>()
  for (const file of files) {
    const dir = basename(dirname(file))
    const cover = file.toLowerCase() === join('photos', 'cover.mp4')
    const target = cover ? ride.chapters[0] : galleryChapter(dir, ride.chapters)
    const keys = [file, join('photos', dir, basename(file))].flatMap((name) =>
      ['/', '\\'].map((sep) => sha(join(folder, name).replaceAll('\\', '/').replaceAll('/', sep))),
    )
    const upright = keys.map(uprightKey)
    let m = items.find((m) => keys.includes(fileKey(m)) || upright.includes(fileKey(m)))
    // This sky photograph was renamed after its first import. Keep the existing media ID.
    if (!m && basename(file) === 'IMG_7020.HEIC' && dir === 'hunza')
      m = items.find((m) => m.src === '/media/b4d4e5bb-0612-43c1-90fa-9fd729e47f33.webp')
    if (!m || used.has(m.src)) throw Error('Check existing derivative for ' + file)
    used.add(m.src)
    const frame = await prepareFrame(m, upright.includes(fileKey(m)) ? '' : basename(file))
    if (cover) frame.tripFilm = true
    const list = groups.get(target.id) || []
    list.push(frame)
    groups.set(target.id, list)
  }
  if (!files.length) throw Error('No gallery files')
  for (const c of ride.chapters) {
    c.media = [...(groups.get(c.id) || []), ...c.media.filter((m) => !used.has(m.src))]
    if (c.media.length) console.log(c.slug, c.media.length)
  }
  const output = ride.chapters.flatMap((c) => c.media)
  if (items.length !== output.length || new Set(output.map((m) => m.id)).size !== items.length)
    throw Error('Conflicting media references')
  console.log('Matched', used.size, 'of', files.length)
}

async function main() {
  const path = '.local/journal.json'
  const before = await readFile(path, 'utf8')
  const journal = JSON.parse(before)
  const ride: Ride = journal.content.rides.find(hasTimeline)
  if (!ride) throw Error('Trip missing')
  const original = JSON.stringify(ride)
  await organize(ride)
  siteSchema.parse(journal.content)
  if (original === JSON.stringify(ride)) {
    console.log('Already organized')
    return
  }
  if (!process.argv.includes('--apply')) {
    console.log('Dry run. Pass --apply to save')
    return
  }
  const lock = await open('.local/writing', 'wx')
  try {
    if ((await readFile(path, 'utf8')) !== before) throw Error('Journal changed during import')
    const backup = '.local/journal-before-timeline-' + journal.revision + '.json'
    await writeFile(backup, before, { flag: 'wx' })
    const tmp = path + '.' + randomUUID()
    journal.revision++
    await writeFile(tmp, JSON.stringify(journal), { flag: 'wx' })
    await rename(tmp, path)
    console.log('Saved revision', journal.revision, 'backup', backup)
  } finally {
    await lock.close()
    await unlink('.local/writing')
  }
}
main().catch((e) => {
  console.error(e)
  process.exitCode = 1
})
