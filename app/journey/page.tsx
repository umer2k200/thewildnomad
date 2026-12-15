import { readSite } from '@/lib/data'
import { dated, year, rideLink, unique } from '@/lib/model'
import { Photo } from '@/components/Photo'
import { Notice } from '@/components/Editorial'
import Link from 'next/link'
import { meta } from '@/lib/seo'
export const metadata = meta('/journey', 'My journey')
export default async function Journey() {
  const { rides, bikes, plans, entries } = await readSite()
  const events = [
    ...rides.map((r) => ({
      year: year(r),
      date: r.start,
      title: r.title,
      cover: r.cover,
      body: r.body,
      href: rideLink(r),
      notes: plans.filter((p) => p.visitedId === r.id),
    })),
    ...entries.map((e) => ({
      year: e.date?.slice(0, 4) || 'Undated',
      date: e.date,
      title: e.title,
      cover: e.cover,
      body: e.body,
      href: '/garage#' + e.slug,
      notes: [],
    })),
  ].sort((a, b) => (a.date || '9999').localeCompare(b.date || '9999'))
  const years = unique(events.map((e) => e.year))
  return (
    <>
      <Notice />
      <div className="wrap">
        <section className="intro split">
          <div>
            <p className="eyebrow">My journey</p>
            <h1>Muhammad Umer Zeeshan</h1>
            <p className="excerpt">
              I’m a software engineer and motorcycle traveller from Pakistan. I ride a{' '}
              {bikes[0].name}. I built Wild Nomad to help plan trips. This is where I keep the
              photographs and the notes from mine.
            </p>
            <div className="actions">
              <Link className="textlink" href="/stats">
                Lifetime stats ↗
              </Link>
              <Link className="textlink" href="/bucket-list">
                Bucket list ↗
              </Link>
            </div>
          </div>
          <Photo item={rides[0]?.cover || bikes[0].cover} priority />
        </section>
        <nav className="jump">
          {years.map((y) => (
            <a key={y} href={'#y' + y}>
              {y}
            </a>
          ))}
        </nav>
        {years.map((y) => (
          <section className="timeline" id={'y' + y} key={y}>
            <h2>{y === 'Undated' ? 'Undated memories' : y}</h2>
            <div>
              {events
                .filter((e) => e.year === y)
                .map((e) => (
                  <div className="moment" key={e.href}>
                    <Photo item={e.cover} sizes="35vw" />
                    <div>
                      <p className="micro">{dated(e.date)}</p>
                      <h3>
                        <Link href={e.href}>{e.title} ↗</Link>
                      </h3>
                      <p>{e.body.slice(0, 230)}</p>
                      {e.notes.map((n) => (
                        <blockquote key={n.id}>From my bucket list · {n.body}</blockquote>
                      ))}
                    </div>
                  </div>
                ))}
            </div>
          </section>
        ))}
      </div>
    </>
  )
}
