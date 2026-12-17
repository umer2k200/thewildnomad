import { createHash } from 'node:crypto'
import { execFile } from 'node:child_process'
import { promisify } from 'node:util'
import { mkdir, readdir, readFile, writeFile, stat } from 'node:fs/promises'
import { join, extname, basename, relative } from 'node:path'
import sharp from 'sharp'
import { siteSchema, type Site } from '../lib/model'
import { galleryChapter, hasTimeline } from '../lib/trip-timeline'
import { prepareFrame } from './timeline-media'

const exec = promisify(execFile)
const root = '.local/inbox/trips'
const ffmpeg =
  process.env.FFMPEG_PATH ||
  'C:/Users/Umar/AppData/Local/Microsoft/WinGet/Packages/Gyan.FFmpeg_Microsoft.Winget.Source_8wekyb3d8bbwe/ffmpeg-9.1-full_build/bin/ffmpeg'
const norm = (s: string) => s.toLowerCase().replace(/\s+/g, ' ').trim()
const skarduPlaces = ['skardu', 'khaplu', 'kharpocho', 'shigar', 'sarfranga', 'soq', 'ringchen']

function uuid(key: string) {
  const h = createHash('sha256').update(key).digest('hex')
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20, 32)}`
}
async function files(dir: string): Promise<string[]> {
  const out: string[] = []
  for (const name of await readdir(dir)) {
    const path = join(dir, name)
    if ((await stat(path)).isDirectory()) out.push(...(await files(path)))
    else out.push(path)
  }
  return out.sort((a, b) => a.localeCompare(b, undefined, { numeric: true }))
}
async function still(path: string) {
  let input = path
  const ext = extname(path).toLowerCase()
  if (ext === '.heic' || ext === '.dng') {
    input = join('.local', 'frame-' + uuid(path) + '.jpg')
    await exec(ffmpeg, ['-y', '-nostdin', '-loglevel', 'error', '-i', path, '-frames:v', '1', input])
  }
  const webp = await sharp(input, { limitInputPixels: 80_000_000 })
    .rotate()
    .resize({ width: 2400, height: 2400, fit: 'inside', withoutEnlargement: true })
    .webp({ quality: 84 })
    .toBuffer()
  const meta = await sharp(webp).metadata()
  return { webp, wide: (meta.width || 0) >= (meta.height || 1) }
}
async function film(path: string, id: string) {
  const out = join('.local/derived', id + '.mp4')
  await exec(ffmpeg, [
    '-y',
    '-nostdin',
    '-loglevel',
    'error',
    '-i',
    path,
    '-map_metadata',
    '-1',
    '-vf',
    "scale='min(1280,iw)':-2",
    '-c:v',
    'libx264',
    '-crf',
    '30',
    '-preset',
    'veryfast',
    '-c:a',
    'aac',
    '-b:a',
    '96k',
    '-movflags',
    '+faststart',
    out,
  ])
  return readFile(out)
}

async function main() {
  const journal = JSON.parse(await readFile('.local/journal.json', 'utf8'))
  const site = siteSchema.parse(journal.content) as Site
  await mkdir('.local/derived', { recursive: true })
  await mkdir('.local/original', { recursive: true })
  const folders = (await readdir(root)).filter((name) => name !== '_example')
  let images = 0
  let videos = 0
  for (const ride of site.rides) {
    const folder = ride.folderName && folders.find((name) => norm(name) === norm(ride.folderName!))
    if (!folder) continue
    const list = await files(join(root, folder))
    const media: { chapter: number; item: Site['rides'][number]['chapters'][number]['media'][number]; cover?: boolean; wide?: boolean }[] = []
    let n = 0
    for (const path of list) {
      const ext = extname(path).toLowerCase()
      const image = ['.jpg', '.jpeg', '.png', '.webp', '.heic', '.dng'].includes(ext)
      const video = ['.mp4', '.mov'].includes(ext)
      if (!image && !video) continue
      const id = uuid(relative(root, path))
      const rel = relative(join(root, folder), path)
      const place = norm(
        rel
          .split(/[\\/]/)
          .slice(0, -1)
          .filter((part) => norm(part) !== 'photos')
          .at(-1) || '',
      )
      const name = basename(path, ext).toLowerCase()
      const alt = place
        ? place.replace(/\b\w/g, (c) => c.toUpperCase())
        : ride.destination + (ride.dateLabel ? ', ' + ride.dateLabel : '')
      if (image) {
        const made = await still(path)
        await writeFile('.local/derived/' + id + '.webp', made.webp)
        images++
        media.push({
          chapter: chapterFor(ride, place, n),
          cover: name.startsWith('cover'),
          wide: made.wide,
          item: { id: ride.slug + '-m' + n, kind: 'image', src: '/media/' + id + '.webp', alt, caption: alt },
        })
      } else {
        process.stdout.write('video ' + rel + '\n')
        try {
          if ((await stat('.local/derived/' + id + '.mp4')).size < 1000) throw Error()
        } catch {
          await film(path, id)
        }
        videos++
        media.push({
          chapter: chapterFor(ride, place, n),
          cover: name.startsWith('cover'),
          item: { id: ride.slug + '-m' + n, kind: 'video', src: '/media/' + id + '.mp4', alt, caption: alt },
        })
      }
      if (hasTimeline(ride)) {
        const entry = media[media.length - 1]
        entry.item = await prepareFrame(entry.item, basename(path), ffmpeg)
        if (!place && video && name === 'cover') entry.item.tripFilm = true
      }
      n++
    }
    ride.chapters.forEach((c) => (c.media = []))
    for (const entry of media) ride.chapters[entry.chapter]?.media.push(entry.item)
    const covers = media.filter((m) => m.item.kind === 'image' && (m.cover || m.wide))
    const cover = covers.find((m) => m.cover && m.wide) || covers.find((m) => m.wide) || covers[0] || media.find((m) => m.item.kind === 'image')
    if (cover)
      ride.cover = {
        ...cover.item,
        kind: 'image',
        alt: ride.destination + (ride.dateLabel ? ', ' + ride.dateLabel : ''),
        caption: ride.destination,
      }
  }
  const content = siteSchema.parse(site)
  await writeFile('.local/journal.json', JSON.stringify({ revision: journal.revision + 1, content }))
  const withCover = content.rides.filter((r) => r.cover).length
  console.log(JSON.stringify({ images, videos, withCover }))
}
function chapterFor(ride: Site['rides'][number], place: string, index: number) {
  if (hasTimeline(ride)) {
    return place ? ride.chapters.indexOf(galleryChapter(place, ride.chapters)) : 0
  }
  if (place) {
    const want = skarduPlaces.some((p) => place.includes(p)) ? 'skardu' : 'hunza'
    const at = ride.chapters.findIndex((c) => c.slug === want || c.stop?.place.id === want)
    if (at >= 0) return at
  }
  return Math.min(index, ride.chapters.length - 1)
}
main()
