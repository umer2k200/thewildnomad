import type { MetadataRoute } from 'next'
import { readSite, demo } from '@/lib/data'
import { origin } from '@/lib/seo'
import { hasStories } from '@/lib/films'
export const dynamic = 'force-dynamic'
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  if (demo || !process.env.SITE_URL) return []
  const site = await readSite()
  return [
    '/',
    '/journey',
    '/map',
    '/garage',
    ...(hasStories(site) ? ['/stories'] : []),
    ...site.rides.map((r) => '/expeditions/' + r.slug),
    ...site.stories.map((s) => '/stories/' + s.slug),
  ].map((path) => ({ url: new URL(path, origin).href }))
}
