import Link from 'next/link'
import { ArrowUpRight } from 'lucide-react'
import { readSite } from '@/lib/data'
import { poster } from '@/lib/demo'
import { dates, rideLink } from '@/lib/model'
import { still } from '@/lib/atlas'
import { rideDistance } from '@/lib/track'
import { Cover, Atlas } from '@/components/Home'
import { Photo } from '@/components/Photo'
import { meta } from '@/lib/seo'
export async function generateMetadata() {
  const { rides } = await readSite()
  return meta(
    '/',
    'Motorcycle journeys through Pakistan',
    undefined,
    rides.some((r) => r.slug === 'northern-expedition') ? poster : rides[0] && still(rides[0]),
  )
}
export default async function Home() {
  const { rides, bikes } = await readSite()
  const ride = rides.find((r) => r.slug === 'hunza-skardu-2026-09') || rides[0],
    bike = bikes[0]
  const sample = rides.some((r) => r.slug === 'northern-expedition')
  const images = rides.flatMap((r) => {
    const image = still(r)
    if (!image) return []
    const chapter = r.chapters.find((c) => c.media.some((m) => m.src === image.src))
    return [
      {
        image,
        place: chapter?.stop?.place.name || r.destination || r.title,
        when: dates(r),
        href: rideLink(r, chapter),
      },
    ]
  })
  if (sample && ride)
    images.unshift({ image: poster, place: 'Demo', when: '', href: rideLink(ride) })
  const days = rides.reduce((sum, r) => sum + (r.days ?? 0), 0)
  return (
    <>
      <Cover images={images.slice(0, 3)} />
      <section className="logbook wrap" id="log">
        <div>
          <p className="eyebrow">Expeditions</p>
          <strong>{rides.length}</strong>
        </div>
        <div>
          <p className="eyebrow">On the road</p>
          <strong>
            6,500+<small>km</small>
          </strong>
        </div>
        <div>
          <p className="eyebrow">Days logged</p>
          <strong>{days || '—'}</strong>
        </div>
        <div>
          <p className="eyebrow">Chapters</p>
          <strong>{rides.reduce((sum, r) => sum + r.chapters.length, 0)}</strong>
        </div>
      </section>
      {ride && (
        <>
          <Atlas ride={ride} />
          <section className="feature wrap">
            <Link href={rideLink(ride)} className="featureShot">
              <Photo item={still(ride)} />
            </Link>
            <div className="featureInfo">
              <p className="eyebrow">Featured expedition{sample ? ' · Demo' : ''}</p>
              <h2>{ride.title}</h2>
              <p className="excerpt">
                {ride.chapters[0]?.body.split('\n')[0].slice(0, 240) || ride.body}
              </p>
              <Link className="textlink" href={rideLink(ride)}>
                Read the journal <ArrowUpRight />
              </Link>
            </div>
            <div className="strip micro">
              {ride.days != null && <span>{ride.days + (ride.days === 1 ? ' day' : ' days')}</span>}
              {rideDistance(ride).label && <span>{rideDistance(ride).label}</span>}
              {ride.origin && <span>From {ride.origin}</span>}
              <span>{ride.destination || ride.region}</span>
              {ride.creditBike && <span>{bike.name}</span>}
            </div>
          </section>
        </>
      )}
      <section id={ride ? undefined : 'atlas'} className="machine">
        <Photo item={bike.cover} />
        <div>
          <p className="eyebrow">In the garage</p>
          <h2>{bike.name}</h2>
          <Link className="textlink" href="/garage">
            Meet my motorcycle <ArrowUpRight />
          </Link>
        </div>
      </section>
    </>
  )
}
