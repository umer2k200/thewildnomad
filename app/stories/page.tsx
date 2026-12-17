import { readSite } from '@/lib/data'
import { unique } from '@/lib/model'
import { Head, Archive } from '@/components/Editorial'
import Link from 'next/link'
import { meta } from '@/lib/seo'
import { films } from '@/lib/films'
import FilmLibrary from './FilmLibrary'
export const metadata = meta('/stories', 'Stories')
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ category?: string }>
}) {
  const site = await readSite()
  const { stories } = site,
    reels = films(site),
    { category } = await searchParams
  return (
    <>
      {reels.length > 0 && (!category || !stories.length) && <FilmLibrary clips={reels} />}
      {(!!stories.length || !reels.length) && (
        <>
          <Head label="Field notes and essays" title="Stories" />
          <div className="wrap">
            <nav className="jump flex-wrap">
              {['All', ...unique(stories.map((s) => s.category))].map((c) => (
                <Link
                  key={c}
                  aria-current={(category || 'All') === c ? 'page' : undefined}
                  href={c === 'All' ? '/stories' : '/stories?category=' + encodeURIComponent(c)}
                >
                  {c}
                </Link>
              ))}
            </nav>
            <Archive items={stories.filter((s) => !category || s.category === category)} />
          </div>
        </>
      )}
    </>
  )
}
