import { mkdir, readFile, writeFile, mkdtemp, unlink, rmdir } from 'node:fs/promises'
import { execFile } from 'node:child_process'
import { promisify } from 'node:util'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { S3Client, GetObjectCommand, PutObjectCommand } from '@aws-sdk/client-s3'
import sharp from 'sharp'
import { demo } from './store'
import type { Site } from './model'

function client() {
  const {
    R2_ENDPOINT: endpoint,
    R2_ACCESS_KEY_ID: accessKeyId,
    R2_SECRET_ACCESS_KEY: secretAccessKey,
  } = process.env
  if (!endpoint || !accessKeyId || !secretAccessKey) throw Error('Configure private storage')
  return new S3Client({ region: 'auto', endpoint, credentials: { accessKeyId, secretAccessKey } })
}
export async function put(key: string, data: Buffer) {
  if (demo) {
    await mkdir('.local/' + key.split('/')[0], { recursive: true })
    await writeFile('.local/' + key, data, { flag: 'wx' })
  } else
    await client().send(
      new PutObjectCommand({ Bucket: process.env.R2_BUCKET, Key: key, Body: data }),
    )
}
export async function get(file: string) {
  const key = 'derived/' + file
  if (demo) return readFile('.local/' + key)
  const { Body } = await client().send(
    new GetObjectCommand({ Bucket: process.env.R2_BUCKET, Key: key }),
  )
  if (!Body) throw Error('Missing file')
  return Buffer.from(await Body.transformToByteArray())
}
export function referenced(site: Site, path: string) {
  return (
    [...site.bikes, ...site.rides, ...site.stories, ...site.entries, ...site.plans].some(
      (r) => r.cover?.src === path || (r.cover?.kind === 'video' && r.cover.poster === path),
    ) ||
    site.stories.some((s) => s.media.some((m) => m.src === path || (m.kind === 'video' && m.poster === path))) ||
    site.rides.some((r) =>
      r.chapters.some((c) => c.media.some((m) => m.src === path || (m.kind === 'video' && m.poster === path))),
    )
  )
}
export async function imageDerivative(input: Buffer) {
  const src = sharp(input, { limitInputPixels: 48000000, failOn: 'error' })
  const meta = await src.metadata()
  if (!['jpeg', 'png', 'webp'].includes(meta.format) || (meta.pages || 1) > 1)
    throw Error('Unsupported photo')
  return src
    .rotate()
    .resize({ width: 2400, height: 2400, fit: 'inside', withoutEnlargement: true })
    .webp({ quality: 87 })
    .toBuffer()
}
export async function transcode(bytes: Buffer, audio: boolean) {
  if (bytes.toString('ascii', 4, 8) !== 'ftyp') throw Error('Invalid MPEG-4')
  const temp = await mkdtemp(join(tmpdir(), 'nomad-')),
    file = join(temp, 'input.mp4'),
    out = join(temp, audio ? 'out.m4a' : 'out.mp4')
  try {
    await writeFile(file, bytes)
    await promisify(execFile)(
      process.env.FFMPEG_PATH || 'ffmpeg',
      [
        '-nostdin',
        '-loglevel',
        'error',
        '-protocol_whitelist',
        'file',
        '-f',
        'mov',
        '-i',
        file,
        '-map_metadata',
        '-1',
        '-map_chapters',
        '-1',
        '-sn',
        '-dn',
        ...(audio
          ? ['-vn', '-map', '0:a:0']
          : [
              '-map',
              '0:v:0',
              '-map',
              '0:a:0?',
              '-c:v',
              'libx264',
              '-pix_fmt',
              'yuv420p',
              '-vf',
              'scale=min(1920\\,iw):-2',
              '-crf',
              '22',
            ]),
        '-c:a',
        'aac',
        '-movflags',
        '+faststart',
        out,
      ],
      { timeout: 180000, windowsHide: true },
    )
    return await readFile(out)
  } finally {
    await Promise.allSettled([unlink(file), unlink(out)])
    await rmdir(temp)
  }
}
