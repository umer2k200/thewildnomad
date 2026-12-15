import { owner, denied } from '@/lib/session'
import { gpx } from '@/lib/gpx'
import { imageDerivative, put, transcode } from '@/lib/assets'
export const maxDuration = 200
export async function POST(req: Request) {
  if (!(await owner(req))) return denied()
  const limit = 64000000
  if (Number(req.headers.get('content-length')) > limit + 16384)
    return new Response(null, { status: 413 })
  try {
    const form = await req.formData(),
      file = form.get('file'),
      id = crypto.randomUUID()
    if (!(file instanceof File) || !file.size || file.size > limit) throw Error()
    const bytes = Buffer.from(await file.arrayBuffer())
    if (form.has('privacy')) {
      const segments = gpx(bytes.toString('utf8'), JSON.parse(String(form.get('privacy'))))
      await put('original/' + id + '.gpx', bytes)
      return Response.json({ id, segments })
    }
    const audio = file.type === 'audio/mp4' || file.type === 'audio/x-m4a'
    const video = file.type === 'video/mp4'
    const image = ['image/jpeg', 'image/png', 'image/webp'].includes(file.type)
    if (!audio && !video && !image) throw Error()
    const data = image ? await imageDerivative(bytes) : await transcode(bytes, audio)
    if (data.length > limit) throw Error()
    const name = id + (image ? '.webp' : audio ? '.m4a' : '.mp4')
    await put('original/' + id, bytes)
    await put('derived/' + name, data)
    return Response.json({
      id,
      kind: image ? 'image' : audio ? 'audio' : 'video',
      src: '/media/' + name,
      alt: '',
    })
  } catch {
    return Response.json(
      {
        error:
          'Upload failed. Check format, size, privacy cuts and storage. Recordings need FFmpeg.',
      },
      { status: 422 },
    )
  }
}
