import { notFound } from 'next/navigation'
import { meta } from '@/lib/seo'
import Link from 'next/link'
import { ArrowUpRight } from 'lucide-react'
import { readSite, demo } from '@/lib/data'
import { dates, categories, mapLink, km, appLink, fmt } from '@/lib/model'
import { distance } from '@/lib/track'
import { expenses } from '@/lib/costs'
import { Photo } from '@/components/Photo'
import { Gallery, Prose } from '@/components/Media'
import Chapters from '@/components/Chapters'
import { Notice, Archive } from '@/components/Editorial'
type Props = { params: Promise<{ slug: string }> }
export async function generateMetadata({ params }: Props) {
  const { slug } = await params,
    r = (await readSite()).rides.find((r) => r.slug === slug)
  return r ? meta('/expeditions/' + slug, r.title, r.body, r.cover) : { robots: { index: false } }
}
export default async function Page({ params }: Props) {
  const { slug } = await params,
    site = await readSite(),
    ride = site.rides.find((r) => r.slug === slug)
  if (!ride) notFound()
  const bike = site.bikes.find((b) => b.id === ride.bikeId),
    d = distance(ride)
  const media = ride.chapters.flatMap((c) => c.media).filter((m) => m.kind !== 'audio')
  const stories = site.stories.filter((s) => s.rideId === ride.id)
  const action = appLink(ride, process.env.WILD_NOMAD_URL)
  return (
    <>
      <Notice />
      <section className="heroScene">
        <Photo item={ride.cover} priority />
        <div>
          <p className="eyebrow">{ride.region}</p>
          <h1>{ride.title}</h1>
          <div className="excerpt">
            <Prose text={ride.body} />
          </div>
          <p className="micro">
            {[dates(ride), bike?.name, ride.days ? ride.days + ' days' : '', d != null ? km(d) : '']
              .filter(Boolean)
              .join(' · ')}
          </p>
        </div>
      </section>
      <nav className="jump" aria-label="Expedition sections">
        <a href="#story">Story</a>
        <Link href={mapLink(ride)}>Route ↗</Link>
        <a href="#costs">Costs</a>
        {!!media.length && <a href="#gallery">Gallery</a>}
      </nav>
      {demo && (
        <p className="wrap small mt-6">
          These chapters illustrate the reading order. The actual sequence and GPS track are
          unverified.
        </p>
      )}
      <Chapters ride={ride} />
      {media.length > 1 && media[1].kind === 'image' && (
        <div className="panorama">
          <Photo item={media[1]} />
        </div>
      )}
      <section id="costs" className="wrap split">
        <div>
          <p className="eyebrow">PKR · {dates(ride) || 'Undated'}</p>
          <h2>Ride costs</h2>
        </div>
        {ride.expenses.length ? (
          <div>
            <table>
              <thead>
                <tr>
                  <th>Category</th>
                  <th>My share</th>
                  <th>Group</th>
                </tr>
              </thead>
              <tbody>
                {[...categories, undefined].map((k) => (
                  <tr key={k || 'total'}>
                    <th>{k || 'Total'}</th>
                    {(['mine', 'group'] as const).map((side) => {
                      const value = expenses(ride, side, k)
                      return <td key={side}>{value != null ? fmt(value) : '—'}</td>
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
            <p className="small">A dash indicates an incomplete record.</p>
          </div>
        ) : (
          <p>Costs haven’t been recorded for this ride.</p>
        )}
      </section>
      <div className="wrap">
        {!!media.length && (
          <section id="gallery">
            <p className="eyebrow">Gallery</p>
            <Gallery items={media} grid />
          </section>
        )}
        <section className="closing">
          {ride.closing && (
            <>
              <p className="eyebrow">Closing note</p>
              <Prose text={ride.closing} />
            </>
          )}
          <div className="actions">
            {action && (
              <a className="btn" href={action.href}>
                {action.label} <ArrowUpRight />
              </a>
            )}
            <Link className="textlink" href="/expeditions">
              All expeditions
            </Link>
          </div>
        </section>
        {!!stories.length && (
          <>
            <p className="eyebrow">Related stories</p>
            <Archive items={stories} />
          </>
        )}
      </div>
    </>
  )
}
