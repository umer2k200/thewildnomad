import { publicSite, siteSchema, type Media, type Site } from './model'

export const mediaRoot = '/journal-media/'

// Revalidate both the local editor input and the checked-in release. Parsing
// creates a separate copy, so adapting asset paths cannot mutate the editor.
export function publication(input: unknown, staticPaths = false) {
  const site = publicSite(siteSchema.parse(input))
  const files = new Set<string>()
  const visible = new Set(site.rides.map((r) => r.slug))
  function asset(path: string) {
    if (!path.startsWith('/media/')) throw Error('Demo assets cannot be published')
    const name = path.slice('/media/'.length)
    files.add(name)
    return staticPaths ? mediaRoot + name : path
  }
  function collect(media?: Media) {
    if (!media) return
    media.src = asset(media.src)
    if (media.poster && media.kind === 'video') media.poster = asset(media.poster)
    else delete media.poster
  }
  for (const rows of [site.rides, site.bikes, site.stories, site.entries, site.plans]) {
    for (const row of rows) collect(row.cover)
  }
  for (const ride of site.rides) {
    delete ride.companions
    if (ride.related) ride.related = ride.related.filter((slug) => visible.has(slug))
    for (const chapter of ride.chapters) chapter.media.forEach(collect)
  }
  for (const story of site.stories) story.media.forEach(collect)
  return { site, files }
}

export function publishedMode(mode: string | undefined, environment: string, supabase?: string) {
  return mode === 'published' || (!mode && environment === 'production' && !supabase)
}

export function publicationStats(site: Site, count: number) {
  const chapters = site.rides.reduce((total, ride) => total + ride.chapters.length, 0)
  return site.rides.length + ' rides, ' + chapters + ' chapters, ' + count + ' media files'
}
