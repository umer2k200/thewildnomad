import { Head, Archive } from '@/components/Editorial'
import { readSite } from '@/lib/data'
import { unique, year } from '@/lib/model'
import { meta } from '@/lib/seo'
export const metadata = meta('/expeditions', 'Expeditions')
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ year?: string; region?: string }>
}) {
  const { rides } = await readSite(),
    q = await searchParams
  return (
    <>
      <Head title="Expeditions" label="The ride archive" />
      <div className="wrap">
        <form className="filters max-w-xl">
          <select name="year" aria-label="Year" defaultValue={q.year}>
            <option value="">All years</option>
            {unique(rides.map(year)).map((y) => (
              <option key={y}>{y}</option>
            ))}
          </select>
          <select name="region" aria-label="Region" defaultValue={q.region}>
            <option value="">All regions</option>
            {unique(rides.map((r) => r.region)).map((y) => (
              <option key={y}>{y}</option>
            ))}
          </select>
          <button className="btn secondary">Filter</button>
        </form>
        <Archive
          items={rides.filter(
            (r) => (!q.year || year(r) === q.year) && (!q.region || r.region === q.region),
          )}
        />
      </div>
    </>
  )
}
