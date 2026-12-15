import { readSite, demo } from '@/lib/data'
import { Head } from '@/components/Editorial'
import Garage from '@/components/Garage'
import { meta } from '@/lib/seo'
export const metadata = meta('/garage', 'The garage')
export default async function Page() {
  const { rides, bikes, entries } = await readSite()
  const bike = bikes[0]
  return (
    <>
      <Head title={bike.name} label="The garage" />
      <div className="wrap mb-20">
        <Garage
          entries={entries.filter((e) => e.bikeId === bike.id)}
          bike={bike}
          demo={demo}
          rides={rides}
          url={process.env.BIKE_GLB_PATH}
        />
      </div>
    </>
  )
}
