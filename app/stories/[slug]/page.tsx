import { readSite } from '@/lib/data'
import { notFound } from 'next/navigation'
import { meta } from '@/lib/seo'
import Link from 'next/link'
import { dated, rideLink, mapLink } from '@/lib/model'
import { Photo } from '@/components/Photo'
import { Prose, Gallery } from '@/components/Media'
import { Notice } from '@/components/Editorial'
import Storyboard from '@/components/Storyboard'
type Props = { params: Promise<{ slug: string }> }
export async function generateMetadata({ params }: Props) {
  const { slug } = await params,
    s = (await readSite()).stories.find((s) => s.slug === slug)
  return s ? meta('/stories/' + slug, s.title, s.body, s.cover) : { robots: { index: false } }
}
export default async function Page({ params }: Props) {
  const { slug } = await params,
    { stories, rides } = await readSite()
  const s = stories.find((r) => r.slug === slug)
  if (!s) notFound()
  const r = rides.find((r) => r.id === s.rideId),
    c = r?.chapters.find((c) => c.id === s.chapterId)
  return (
    <>
      <Notice />
      <article>
        <section className="heroScene">
          <Photo item={s.cover} priority />
          <div>
            <p className="eyebrow">
              {s.category} {dated(s.date)}
            </p>
            <h1>{s.title}</h1>
          </div>
        </section>
        {s.storyboard && s.media.length === 3 && <Storyboard media={s.media} />}
        <section className="wrap closing">
          <p className="micro">By Muhammad Umer Zeeshan</p>
          <Prose text={s.body} />
          {(!s.storyboard || s.media.length !== 3) && <Gallery items={s.media} />}
          <div className="actions mt-12">
            {r && (
              <>
                <Link className="btn" href={rideLink(r, c)}>
                  {r.title} ↗
                </Link>
                <Link className="textlink" href={mapLink(r, c)}>
                  View on map
                </Link>
              </>
            )}
            <Link className="textlink" href="/stories">
              All stories
            </Link>
          </div>
        </section>
      </article>
    </>
  )
}
