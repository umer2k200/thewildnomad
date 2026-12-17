import type { Chapter, Ride } from './model'

export const timelineRide = 'hunza-skardu-2026-09'

export function hasTimeline(ride: Pick<Ride, 'id'>) {
  return ride.id === timelineRide
}

// The place folders are more specific than the two older region-wide galleries.
const places: Record<string, string> = {
  'altit fort': 'altit-fort',
  hunza: 'hunza',
  khunjerab: 'khunjerab',
  'passu cones': 'passu',
  shimshal: 'shimshal',
  'chunda valley': 'skardu',
  khaplu: 'khaplu',
  'kharpocho fort': 'kharpocho',
  'ringchen rock': 'ringchen',
  'sarfranga desert': 'sarfranga',
  'shigar valley': 'shigar',
  'soq valley': 'soq',
}
export function galleryChapter(folder: string, chapters: Chapter[]) {
  const name = folder.toLowerCase().trim().replace(/\s+/g, ' ')
  const slug = places[name] ?? name.replaceAll(' ', '-')
  const chapter = chapters.find((c) => c.slug === slug || c.id === slug)
  if (!chapter) throw Error('No matching chapter for ' + folder)
  return chapter
}

export function sequence(chapters: Chapter[]) {
  const film = chapters.flatMap((c) => c.media).find((m) => m.kind === 'video' && m.tripFilm)
  const list = chapters.map((c) => ({ ...c, media: c.media.filter((m) => m !== film) }))
  const firstGallery = list.findIndex((c) => c.media.some((m) => m.kind !== 'audio'))
  return { film, list, introLength: firstGallery === -1 ? list.length : firstGallery }
}
