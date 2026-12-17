import { notFound, redirect } from 'next/navigation'
import { meta } from '@/lib/seo'
import Link from 'next/link'
import { ArrowUpRight } from 'lucide-react'
import { readSite, demo } from '@/lib/data'
import { dates, categories, mapLink, rideLink, partyLabel, appLink, fmt } from '@/lib/model'
import { rideDistance } from '@/lib/track'
import { still as rideStill } from '@/lib/atlas'
import { expenses } from '@/lib/costs'
import { Photo } from '@/components/Photo'
import { Gallery, Prose, WatchFilm } from '@/components/Media'
import Chapters from '@/components/Chapters'
import RouteMap from '@/components/RouteMap'
import TripTimeline from '@/components/TripTimeline'
import { hasTimeline, timelineRide } from '@/lib/trip-timeline'
import styles from '@/components/TripTimeline.module.css'
import { Notice, Archive } from '@/components/Editorial'
type Props = { params: Promise<{ slug: string }> }
export async function generateMetadata({ params }: Props) {
  const { slug } = await params,
    r = (await readSite()).rides.find((r) => r.slug === slug)
  if (!r) return { robots: { index: false } }
  const title = hasTimeline(r)
    ? 'Hunza and Skardu' + (r.days ? ' · ' + r.days + ' days in the north' : '')
    : r.title
  return meta(
    '/expeditions/' + slug,
    [title, dates(r)].filter(Boolean).join(' · '),
    r.body,
    rideStill(r),
  )
}
export default async function Page({ params }: Props) {
  const { slug } = await params,
    site = await readSite(),
    ride = site.rides.find((r) => r.slug === slug)
  if (!ride) {
    // Prefer a published ride over a legacy alias, including in the sample journal.
    if (slug === 'northern-expedition') redirect('/expeditions/' + timelineRide)
    if (slug === 'green-ridges') redirect('/journey?view=rides')
    notFound()
  }
  const bike = site.bikes.find((b) => b.id === ride.bikeId)
  const still = rideStill(ride)
  const media = ride.chapters
    .flatMap((c) => c.media)
    .filter((m) => m.kind !== 'audio' && m.src !== ride.cover?.src)
    .map((m) => (m.kind === 'video' && !m.poster ? { ...m, poster: still?.src } : m))
  const stories = site.stories.filter((s) => s.rideId === ride.id)
  const action = appLink(ride, process.env.WILD_NOMAD_URL)
  const timeline = hasTimeline(ride)
  const dayTrip = ride.days === 1
  const hasCosts = ride.expenses.some((e) => e.mine != null || e.group != null)
  const title =
    timeline && ride.title === [ride.destination, ride.region].join(', ')
      ? ride.destination
      : ride.title
  return (
    <>
      <Notice />
      <section className={'heroScene heroFade' + (timeline ? ' ' + styles.cover : '')}>
        <Photo item={still} priority />
        <div>
          <p className="eyebrow">
            {[ride.region, timeline && dates(ride)].filter(Boolean).join(' · ')}
          </p>
          <h1>{title}</h1>
          <div className="excerpt">
            <Prose text={ride.body} />
          </div>
          <p className="micro">
            {[
              !timeline && dates(ride),
              !timeline && ride.destination,
              ride.creditBike ? bike?.name : '',
              ride.origin ? 'From ' + ride.origin : '',
              ride.days ? ride.days + (ride.days === 1 ? ' day' : ' days') : '',
              rideDistance(ride).label,
              partyLabel(ride.party),
            ]
              .filter(Boolean)
              .join(' · ')}
          </p>
          {ride.cover?.kind === 'video' && <WatchFilm item={ride.cover} />}
        </div>
      </section>
      {!timeline && (
        <nav className="jump" aria-label="Expedition sections">
          <a href="#story">Story</a>
          {(ride.estimate || ride.track || ride.chapters.some((c) => c.stop)) && (
            <Link href={mapLink(ride)}>Route ↗</Link>
          )}
          {hasCosts && <a href="#costs">Costs</a>}
          {!!media.length && <a href="#gallery">Gallery</a>}
        </nav>
      )}
      {demo && ride.slug === 'northern-expedition' && (
        <p className="wrap small mt-6">
          These chapters illustrate the reading order. The actual sequence and GPS track are
          unverified.
        </p>
      )}
      {timeline ? (
        <TripTimeline chapters={ride.chapters} hasCosts={hasCosts} />
      ) : dayTrip ? (
        <section id="story" className="reading dayTrip wrap">
          <aside>
            <RouteMap rides={[ride]} selected={ride} embedded />
            <Link className="textlink" href={mapLink(ride)}>
              Open the map ↗
            </Link>
          </aside>
          <div>
            {ride.chapters.map((c, index) => {
              const image =
                c.media.find((m) => m.kind === 'image' && m.src !== still?.src) ??
                (!media.length && index === ride.chapters.length - 1 ? still : undefined)
              return (
                <article key={c.id} id={c.slug} tabIndex={-1}>
                  <p className="eyebrow">Chapter {String(index + 1).padStart(2, '0')}</p>
                  <h2>{c.title}</h2>
                  <Prose text={c.body} />
                  {c.note && <blockquote>{c.note}</blockquote>}
                  {image && <Gallery items={[image]} />}
                  {c.credit && <p className="small">{c.credit}</p>}
                </article>
              )
            })}
          </div>
        </section>
      ) : (
        <Chapters ride={ride} />
      )}
      {hasCosts && (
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
      )}
      <div className="wrap">
        {!timeline && !!media.length && (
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
            <Link className="textlink" href={'/journey#ride-' + ride.slug}>
              Back to my journey
            </Link>
            <Link className="textlink" href="/journey?view=rides">
              Browse all rides
            </Link>
            {site.rides
              .filter((r) => ride.related?.includes(r.slug))
              .map((r) => (
                <Link key={r.id} className="textlink" href={rideLink(r)}>
                  {r.destination || r.title}
                </Link>
              ))}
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
