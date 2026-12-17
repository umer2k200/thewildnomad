import { dates, rideLink, type Media, type Site } from './model'

import { still as rideStill } from './atlas'

export function films({ rides }: Site) {
  const seen = new Set<string>()
  return rides
    .flatMap((r) => {
      const still = rideStill(r)
      const clips = r.chapters.flatMap((chapter) =>
        chapter.media.map((media) => ({ chapter, media })),
      )
      const cover = r.cover
      const all =
        cover && !clips.some(({ media }) => media.src === cover.src)
          ? [...clips, { chapter: undefined, media: cover }]
          : clips
      return all.flatMap(({ chapter, media }) => {
        if (media.kind !== 'video' || seen.has(media.src)) return []
        seen.add(media.src)
        const local = chapter?.media.find((m) => m.kind === 'image')
        const poster: Media | undefined = media.poster
          ? { ...media, src: media.poster, kind: 'image' }
          : local || still
        return [
          {
            media,
            poster,
            place: r.destination || r.title,
            when: dates(r),
            chapter: chapter?.title,
            href: rideLink(r, chapter),
            date: r.start || r.month || '',
          },
        ]
      })
    })
    .sort((a, b) => b.date.localeCompare(a.date))
}

export function hasStories(site: Site) {
  return site.stories.length > 0 || films(site).length > 0
}
