import { cookies } from 'next/headers'
import { db, demo } from '@/lib/store'
import { config, denied, key, localToken, previewAllowed } from '@/lib/session'
import { allowedOwner, validOrigin } from '@/lib/auth-policy'
export async function POST(req: Request) {
  if (!validOrigin(req, demo, process.env.SITE_URL)) return denied()
  const jar = await cookies()
  const form = await req.formData()
  if (form.has('exit')) {
    jar.delete(key)
    return Response.json({ ok: true })
  }
  if (await previewAllowed()) jar.set(key, await localToken(), config)
  else {
    if (demo || !process.env.OWNER_ID) return denied()
    const { data, error } = await db().auth.signInWithPassword({
      email: String(form.get('email')),
      password: String(form.get('password')),
    })
    if (error || !data.session || !allowedOwner(data.user?.id, process.env.OWNER_ID))
      return denied()
    jar.set(key, data.session.access_token, config)
  }
  return Response.json({ ok: true })
}
