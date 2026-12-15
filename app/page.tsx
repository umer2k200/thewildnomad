import Link from 'next/link'
import { ArrowUpRight } from 'lucide-react'
import { readSite, demo } from '@/lib/data'
import { poster } from '@/lib/demo'
import { rideLink, km, type Media } from '@/lib/model'
import { Cover, Atlas } from '@/components/Home'
import { Photo } from '@/components/Photo'
import { meta } from '@/lib/seo'
export async function generateMetadata() {
  const { rides } = await readSite()
  return meta(
    '/',
    'The Wild Nomad — Motorcycle journeys through Pakistan',
    undefined,
    demo ? poster : rides[0]?.cover,
  )
}
export default async function Home() {
  const { rides, bikes } = await readSite()
  const ride = rides[0],
    bike = bikes[0]
  const images = (demo ? [poster, ...rides.map((r) => r.cover)] : rides.map((r) => r.cover))
    .filter((m): m is Media => !!m)
    .slice(0, 3)
  return (
    <>
      <Cover images={images} demo={demo} />
      {ride && (
        <>
          <Atlas ride={ride} />
          <section className="feature wrap">
            <Link href={rideLink(ride)} className="featureShot">
              <Photo item={ride.cover} />
            </Link>
            <div className="featureInfo">
              <p className="eyebrow">Featured expedition{demo ? ' · Demo' : ''}</p>
              <h2>{ride.title}</h2>
              <p className="excerpt">
                {ride.chapters[0]?.body.split('\n')[0].slice(0, 240) || ride.body}
              </p>
              <Link className="textlink" href={rideLink(ride)}>
                Read the journal <ArrowUpRight />
              </Link>
            </div>
            <div className="strip micro">
              {ride.days != null && <span>{ride.days} days</span>}
              {ride.verifiedMetres != null && <span>{km(ride.verifiedMetres)}</span>}
              <span>{ride.region}</span>
              <span>{bike.name}</span>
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
