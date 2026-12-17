import { readSite } from '@/lib/data'
import { unique } from '@/lib/model'
import { journeyMoments } from '@/lib/journey'
import { Notice } from '@/components/Editorial'
import { meta } from '@/lib/seo'
import Album from './Album'
import JourneyTimeline from './JourneyTimeline'
import { JourneyActions, RideIndex } from './RideIndex'

export const metadata = meta('/journey', 'My journey')

export default async function Journey() {
  const site = await readSite()
  const moments = journeyMoments(site)
  const years = unique(moments.filter((m) => m.date).map((m) => m.year))
  const span = years.length > 1 ? years[0] + ' — ' + years.at(-1) : years[0]
  const prints = moments
    .filter((m) => m.print && m.date)
    .reverse()
    .map(({ id, place, when, print, frames }) => {
      const lake = frames.find((m) => m.kind === 'image' && m.id === 'hunza-skardu-2026-09-m7')
      return {
        id,
        place: lake ? 'Attabad' : place,
        when,
        print: lake ? { ...lake, vertical: 98 } : print,
      }
    })
  return (
    <>
      <Notice />
      <Album prints={prints}>
        <p className="eyebrow">My journey {span && <span>{span}</span>}</p>
        <h1>
          Umer <br />
          Zeeshan
        </h1>
        <p className="excerpt">
          I’m a software engineer and motorcycle traveller from Pakistan. I ride a{' '}
          {site.bikes[0].name}. I built Wild Nomad to help plan trips. These are the photographs and
          notes I brought home.
        </p>
        <JourneyActions total={site.rides.length} start={years[0]} />
      </Album>
      <RideIndex moments={moments} span={span} />
      {moments.length > 0 && <JourneyTimeline moments={moments} />}
    </>
  )
}
