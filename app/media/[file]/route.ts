import { owner } from '@/lib/session'
import { readSite } from '@/lib/data'
import { get, referenced } from '@/lib/assets'
export async function GET(req: Request, { params }: { params: Promise<{ file: string }> }) {
  const { file } = await params
  const missing = () => new Response(null, { status: 404 })
  if (!/^[a-f0-9-]{36}\.(webp|mp4|m4a)$/.test(file)) return missing()
  if (!referenced(await readSite(), '/media/' + file) && !(await owner())) return missing()
  try {
    const data = await get(file),
      len = data.length
    const headers = new Headers({
      'Content-Type': file.endsWith('.webp')
        ? 'image/webp'
        : file.endsWith('.mp4')
          ? 'video/mp4'
          : 'audio/mp4',
      'Cache-Control': 'private, no-store',
      'Accept-Ranges': 'bytes',
      'X-Robots-Tag': 'noindex',
    })
    const range = req.headers.get('range')?.match(/^bytes=(\d+)-(\d*)$/)
    const start = Number(range?.[1] || 0),
      end = Math.min(Number(range?.[2] || len - 1), len - 1)
    if (start > end) return new Response(null, { status: 416 })
    if (range) headers.set('Content-Range', 'bytes ' + start + '-' + end + '/' + len)
    headers.set('Content-Length', String(end - start + 1))
    return new Response(new Uint8Array(data.subarray(start, end + 1)), {
      status: range ? 206 : 200,
      headers,
    })
  } catch {
    return missing()
  }
}
