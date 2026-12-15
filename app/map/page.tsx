import { readSite, demo } from '@/lib/data'
import Explorer from '@/components/Explorer'
import './map.css'
import { meta } from '@/lib/seo'
export const metadata = meta('/map', 'Route map')
export default async function MapPage() {
  const { rides, plans } = await readSite()
  return (
    <>
      <h1 className="sr-only">Explore the map</h1>
      <Explorer rides={rides} plans={plans.filter((b) => !b.visitedId)} demo={demo} />
    </>
  )
}
