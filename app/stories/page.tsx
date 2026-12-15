import { readSite } from '@/lib/data'
import { unique } from '@/lib/model'
import { Head, Archive } from '@/components/Editorial'
import Link from 'next/link'
import { meta } from '@/lib/seo'
export const metadata = meta('/stories', 'Stories')
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ category?: string }>
}) {
  const { stories } = await readSite(),
    { category } = await searchParams
  return (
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
  )
}
