import Link from 'next/link'
import { ArrowUpRight } from 'lucide-react'
import { Photo } from './Photo'
import { readSite } from '@/lib/data'
import { dated, dates, partyLabel, rideLink, type Story, type Ride } from '@/lib/model'
import { rideDistance } from '@/lib/track'
export async function Notice() {
  const sample = (await readSite()).rides.some((r) => r.slug === 'northern-expedition')
  return sample ? (
    <div className="notice">Demo journal · Illustrative media, dates, tracks and figures</div>
  ) : null
}
export function Head({
  label,
  title,
  children,
}: {
  label: string
  title: string
  children?: React.ReactNode
}) {
  return (
    <>
      <Notice />
      <div className="wrap head">
        <p className="eyebrow">{label}</p>
        <h1>{title}</h1>
        {children}
      </div>
    </>
  )
}
export function Archive({ items }: { items: (Ride | Story)[] }) {
  return (
    <div className="archive">
      {!items.length && <p className="excerpt">No published entries here yet.</p>}
      {items.map((item) => {
        const ride = 'chapters' in item
        return (
          <Link
            key={item.id}
            className="archiveItem"
            href={ride ? rideLink(item) : '/stories/' + item.slug}
          >
            <Photo item={item.cover} sizes="(max-width:800px) 100vw, 50vw" />
            <div>
              <p className="micro">
                {(ride
                  ? [
                      item.origin ? 'From ' + item.origin : '',
                      item.days ? item.days + (item.days === 1 ? ' day' : ' days') : '',
                      rideDistance(item).label,
                      partyLabel(item.party),
                      dates(item),
                    ]
                  : [item.category, dated(item.date)])
                  .filter(Boolean)
                  .join(' · ')}
              </p>
              <h2>{item.title}</h2>
              <span className="textlink">
                {ride ? 'Open expedition' : 'Read story'}
                <ArrowUpRight />
              </span>
            </div>
          </Link>
        )
      })}
    </div>
  )
}
