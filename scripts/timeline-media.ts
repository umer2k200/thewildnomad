import { execFile } from 'node:child_process'
import { createHash } from 'node:crypto'
import { promisify } from 'node:util'
import { readFile, writeFile, stat } from 'node:fs/promises'
import { basename, extname, join } from 'node:path'
import sharp from 'sharp'
import type { Media } from '../lib/model'

const run = promisify(execFile)
export const sha = (s: string) => createHash('sha256').update(s).digest('hex').slice(0, 32)
export const fileKey = (m: Media) => basename(m.src, extname(m.src)).replaceAll('-', '')

const uuid = (key: string) =>
  key.replace(/^(........)(....)(....)(....)(............)$/, '$1-$2-$3-$4-$5')
export const uprightKey = (key: string) => sha('upright:' + key)

// Only the Chunda clip was filmed sideways. Apply a display matrix to a new
// site copy, preserving both original video streams and playback controls.
export async function prepareFrame(
  m: Media,
  fileName: string,
  ffmpeg = process.env.FFMPEG_PATH || 'ffmpeg',
): Promise<Media> {
  let file = join('.local/derived', basename(m.src))
  if (fileName.toLowerCase() === 'chunda.mp4') {
    const name = uuid(uprightKey(fileKey(m))) + '.mp4'
    const output = join('.local/derived', name)
    if (!(await stat(output).catch(() => null))?.size) {
      await run(
        ffmpeg,
        [
          '-nostdin',
          '-n',
          '-v',
          'error',
          '-display_rotation',
          '-90',
          '-i',
          file,
          '-c',
          'copy',
          '-movflags',
          '+faststart',
          output,
        ],
        { windowsHide: true },
      )
    }
    file = output
    m = { ...m, src: '/media/' + name }
  }
  if (m.kind === 'image') {
    const { width, height } = await sharp(file).metadata()
    return { ...m, width, height }
  }
  const { stdout } = await run(
    ffmpeg,
    [
      '-nostdin',
      '-v',
      'error',
      '-ss',
      '0.5',
      '-i',
      file,
      '-frames:v',
      '1',
      '-f',
      'image2pipe',
      '-vcodec',
      'mjpeg',
      'pipe:1',
    ],
    { encoding: 'buffer', windowsHide: true, maxBuffer: 16000000 },
  )
  const frame = sharp(stdout)
  const { width, height } = await frame.metadata()
  const bytes = await frame
    .resize({ width: 1200, height: 1260, fit: 'inside', withoutEnlargement: true })
    .webp({ quality: 82 })
    .toBuffer()
  const key = uuid(sha('timeline-still:' + m.src))
  const poster = key + '.webp'
  const dest = join('.local/derived', poster)
  try {
    await writeFile(dest, bytes, { flag: 'wx' })
  } catch (e) {
    if ((e as NodeJS.ErrnoException).code !== 'EEXIST' || !(await readFile(dest)).equals(bytes))
      throw e
  }
  return { ...m, width, height, poster: '/media/' + poster }
}
