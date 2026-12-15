import Link from 'next/link'
import { Head } from '@/components/Editorial'
import { readSite } from '@/lib/data'
import { statistics } from '@/lib/stats'
import { year, unique, km, rideLink } from '@/lib/model'
import Places from '@/components/Places'
import { meta } from '@/lib/seo'
export const metadata = meta('/stats', 'Ride stats')
export default async function Stats({
  searchParams,
}: {
  searchParams: Promise<{ year?: string }>
}) {
  const { rides } = await readSite(),
    y = (await searchParams).year
  const input = rides.filter((r) => !y || year(r) === y)
  const { metrics, chart } = statistics(input)
  return (
    <>
      <Head title="Ride stats" label="From the logbook" />
      <div className="wrap mb-24">
        <nav className="jump">
          {['Lifetime', ...unique(rides.map(year))].map((v) => (
            <Link
              key={v}
              aria-current={v === (y || 'Lifetime') ? 'page' : undefined}
              href={v === 'Lifetime' ? '/stats' : '/stats?year=' + v}
            >
              {v}
            </Link>
          ))}
        </nav>
        <div className="split">
          <div>
            <p className="eyebrow">Cumulative distance</p>
            <h2>{metrics[0].text}</h2>
            <p className="small">{metrics[0].coverage}</p>
            <div className="chart">
              {chart.map(({ ride, metres }) => (
                <Link key={ride.id} href={rideLink(ride)}>
                  <span>{ride.title}</span>
                  <span className="micro">{km(metres)}</span>
                  <i style={{ width: (100 * metres) / (chart.at(-1)!.metres || 1) + '%' }} />
                </Link>
              ))}
            </div>
            <p className="small">
              Dashes indicate missing records. Totals include rides with known values.
            </p>
          </div>
          <dl>
            {metrics.slice(1).map((m) => (
              <div key={m.label} className="metric">
                <dt>
                  {m.label}
                  <p className="small">{m.coverage}</p>
                </dt>
                <dd>{m.text}</dd>
              </div>
            ))}
          </dl>
        </div>
        <p className="eyebrow">Places visited</p>
        {input.length > 0 && <Places rides={input} />}
        <div className="actions mt-8">
          {input.map((r) => (
            <Link key={r.id} className="textlink" href={rideLink(r)}>
              {r.title} ↗
            </Link>
          ))}
        </div>
      </div>
    </>
  )
}
