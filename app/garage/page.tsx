import { readSite, demo } from '@/lib/data'
import { garageDetails, garageRide, touringModel } from '@/lib/garage'
import Garage from '@/components/Garage'
import { Photo } from '@/components/Photo'
import { ArrowUpRight } from 'lucide-react'
import Link from 'next/link'
import { meta } from '@/lib/seo'
import styles from './road.module.css'

export async function generateMetadata() {
  const {
    bikes: [bike],
  } = await readSite()
  return meta(
    '/garage',
    'The garage · ' + bike.name,
    'A closer look at my ' + bike.name + ', the touring setup and photographs from the road.',
    bike.cover?.kind === 'image' ? bike.cover : undefined,
  )
}

export default async function Page() {
  const { rides, bikes, entries } = await readSite()
  const bike = bikes[0]
  const ride = garageRide(bike.id, entries, rides)
  return (
    <>
      <Garage
        entries={garageDetails(bike, entries, rides)}
        bike={bike}
        demo={demo}
        summary={ride?.summary}
        url={
          process.env.BIKE_GLB_PATH ||
          (bike.id === 'gs150' &&
          (bike.cover?.id === 'gs150-touring' || (demo && bike.cover?.src.startsWith('/demo/')))
            ? touringModel
            : undefined)
        }
      />
      {ride && (
        <section className={styles.road} aria-labelledby="on-the-road">
          <div className={styles.heading}>
            <div>
              <p className="eyebrow">
                {[ride.region, ride.date].filter(Boolean).join('  /  ') || ride.title}
              </p>
              <h2 id="on-the-road">On the road</h2>
            </div>
            <Link className={styles.link} href={ride.href}>
              {ride.title} <ArrowUpRight aria-hidden="true" size={19} />
            </Link>
          </div>
          {!!ride.frames.length && (
            <div className={styles.frames}>
              {ride.frames.map(({ photo, name, href }) => (
                <Link key={photo.id} href={href} aria-label={'Open ' + name}>
                  <div className={styles.print}>
                    <Photo item={photo} sizes="(max-width: 700px) 95vw, 50vw" />
                  </div>
                  <span>
                    {name} <ArrowUpRight aria-hidden="true" size={16} />
                  </span>
                </Link>
              ))}
            </div>
          )}
        </section>
      )}
    </>
  )
}
