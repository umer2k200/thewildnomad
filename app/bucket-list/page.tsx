import Link from 'next/link'
import { Head } from '@/components/Editorial'
import { readSite } from '@/lib/data'
import Places from '@/components/Places'
import { Photo } from '@/components/Photo'
import { Prose } from '@/components/Media'
import { meta } from '@/lib/seo'
export const metadata = meta('/bucket-list', 'Bucket list')
export default async function Bucket() {
  const plans = (await readSite()).plans.filter((p) => !p.visitedId)
  return (
    <>
      <Head title="Bucket list" label="Roads ahead">
        <div className="actions mt-5">
          <a href="#list" className="textlink">
            List
          </a>
          {!!plans.length && (
            <a href="#places" className="textlink">
              Map
            </a>
          )}
          <Link href="/journey" className="textlink">
            Completed rides ↗
          </Link>
        </div>
      </Head>
      <div className="wrap mb-24">
        <div id="list">
          {plans.map((p) => (
            <section className="archiveItem" id={p.slug} key={p.id}>
              <Photo item={p.cover} />
              <div>
                {p.season && <p className="eyebrow">{p.season}</p>}
                <h2>{p.title}</h2>
                <Prose text={p.body} />
              </div>
            </section>
          ))}
          {!plans.length && <p>My next destination is still open.</p>}
        </div>
        {!!plans.length && (
          <div id="places">
            <Places plans={plans} />
          </div>
        )}
      </div>
    </>
  )
}
