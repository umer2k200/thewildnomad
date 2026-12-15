'use client'
import { useRouter } from 'next/navigation'
import type { Ride, Plan } from '@/lib/model'
import { rideLink } from '@/lib/model'
import RouteMap from './RouteMap'
const none: Ride[] = []
export default function Places({ rides = none, plans }: { rides?: Ride[]; plans?: Plan[] }) {
  const router = useRouter()
  return (
    <div className="places">
      <RouteMap
        embedded
        rides={rides}
        plans={plans}
        choose={(r, c) => router.push(rideLink(r, c))}
      />
    </div>
  )
}
