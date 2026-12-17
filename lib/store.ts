import { readFile, writeFile, mkdir, rename, open, unlink } from 'node:fs/promises'
import { createClient } from '@supabase/supabase-js'
import { empty, siteSchema, type Site } from './model'
import { demoSite } from './demo'
import { publishedMode } from './publication'

export const demo =
  process.env.NOMAD_MODE === 'demo' ||
  (!process.env.NOMAD_MODE && process.env.NODE_ENV === 'development')
export const published = publishedMode(
  process.env.NOMAD_MODE,
  process.env.NODE_ENV,
  process.env.SUPABASE_URL,
)
export const ownerLogin =
  !published && !demo && !!process.env.OWNER_ID && !!process.env.SUPABASE_URL
export type Snapshot = { revision: number; content: Site }
export function db(token?: string, privileged = false) {
  const key = privileged ? process.env.SUPABASE_SERVICE_ROLE_KEY : process.env.SUPABASE_ANON_KEY
  if (!key || !process.env.SUPABASE_URL) throw Error('Missing Supabase configuration')
  return createClient(process.env.SUPABASE_URL, key, {
    auth: { autoRefreshToken: false, persistSession: false },
    global: token ? { headers: { Authorization: 'Bearer ' + token } } : undefined,
  })
}
const local = '.local/journal.json'
export async function snapshot(token?: string): Promise<Snapshot> {
  if (demo) {
    try {
      const data = JSON.parse(await readFile(local, 'utf8'))
      return { revision: data.revision, content: siteSchema.parse(data.content) }
    } catch (e) {
      if ((e as NodeJS.ErrnoException).code === 'ENOENT') return { revision: 0, content: demoSite }
      throw e
    }
  }
  if (!process.env.SUPABASE_URL) return { revision: 0, content: empty }
  const { data, error } = await db(token, !token)
    .from('journal')
    .select('revision,content')
    .eq('id', 1)
    .single()
  if (error) throw error
  const content = siteSchema.parse(data.content)
  if (JSON.stringify(content).includes('"/demo/')) throw Error('Demo media in live data')
  return { revision: data.revision, content }
}
export async function save(token: string, revision: number, content: Site) {
  if (!token) throw Error('Missing session')
  if (demo) {
    await mkdir('.local', { recursive: true })
    const lock = await open('.local/writing', 'wx')
    try {
      if ((await snapshot()).revision !== revision) return false
      await writeFile(local + '.tmp', JSON.stringify({ revision: revision + 1, content }))
      await rename(local + '.tmp', local)
      return true
    } finally {
      await lock.close()
      await unlink('.local/writing')
    }
  }
  if (JSON.stringify(content).includes('"/demo/')) throw Error('Demo media cannot be published')
  const { data, error } = await db(token)
    .from('journal')
    .update({ revision: revision + 1, content })
    .eq('id', 1)
    .eq('revision', revision)
    .select('revision')
    .maybeSingle()
  if (error) throw error
  return !!data
}
