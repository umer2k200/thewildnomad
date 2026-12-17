import { readSite } from '@/lib/data'
import Explorer from '@/components/Explorer'
import './map.css'
import { meta } from '@/lib/seo'
export const metadata = meta('/map', 'Pakistan · Ride atlas')
export default async function MapPage() {
  const { rides, plans } = await readSite()
  return (
    <Explorer
      rides={rides}
      plans={plans.filter((b) => !b.visitedId)}
      demo={rides.some((r) => r.slug === 'northern-expedition')}
    />
  )
}
