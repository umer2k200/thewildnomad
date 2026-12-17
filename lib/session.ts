import { cookies, headers } from 'next/headers'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { randomBytes } from 'node:crypto'
import { demo, db, ownerLogin } from './store'
import { allowedOwner, canPreview, validOrigin } from './auth-policy'
export const key = 'nomad-owner'
export const config = {
  httpOnly: true,
  sameSite: 'strict' as const,
  path: '/',
  secure: !demo,
  maxAge: 3300,
}
export async function previewAllowed() {
  return canPreview(demo, process.env.NODE_ENV, (await headers()).get('host') || '')
}
export async function localToken() {
  const path = '.local/session'
  await mkdir('.local', { recursive: true })
  try {
    await writeFile(path, randomBytes(32).toString('hex'), { flag: 'wx', mode: 0o600 })
  } catch (e) {
    if ((e as NodeJS.ErrnoException).code !== 'EEXIST') throw e
  }
  return readFile(path, 'utf8')
}
export async function owner(req?: Request) {
  if (req && !validOrigin(req, demo, process.env.SITE_URL)) return
  const token = (await cookies()).get(key)?.value
  if (!token) return
  if (demo) return (await previewAllowed()) && token === (await localToken()) ? token : undefined
  if (!ownerLogin) return
  const { data, error } = await db().auth.getUser(token)
  if (!error && allowedOwner(data.user?.id, process.env.OWNER_ID)) return token
}
export const denied = () =>
  Response.json({ error: 'Owner access required. Sign in again.' }, { status: 403 })
