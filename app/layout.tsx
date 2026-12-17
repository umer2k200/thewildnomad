import '@fontsource/barlow-condensed/latin-700.css'
import '@fontsource/barlow-condensed/latin-800.css'
import '@fontsource-variable/inter/index.css'
import '@fontsource/ibm-plex-mono/latin-500.css'
import './globals.css'
import './reader.css'
import './article.css'
import './features.css'
import Nav, { Brand } from '@/components/Nav'
import SocialLinks, { ContactLink } from '@/components/SocialLinks'
import { demo, readSite } from '@/lib/data'
import { hasStories } from '@/lib/films'
import Link from 'next/link'
export const dynamic = 'force-dynamic'
import { description, origin } from '@/lib/seo'
export const metadata = {
  metadataBase: new URL(origin),
  title: {
    default: 'The Wild Nomad — Motorcycle journeys through Pakistan',
    template: '%s — The Wild Nomad',
  },
  description,
  robots: demo || !process.env.SITE_URL ? { index: false, follow: false } : undefined,
}
export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const site = await readSite()
  const stories = hasStories(site)
  return (
    <html lang="en">
      <body>
        <Nav stories={stories} />
        <main id="main">{children}</main>
        <footer>
          <div>
            <Brand />
            <p>
              Umer Zeeshan
              <br />
              Motorcycle traveller · Pakistan
            </p>
            <ContactLink />
            {demo && site.rides.some((r) => r.slug === 'northern-expedition') && (
              <small>
                Local demo · Illustrative images, routes, dates and figures.{' '}
                <Link href="/admin">Editor ↗</Link>
              </small>
            )}
          </div>
          <nav aria-label="Footer">
            <Link href="/journey">My Journey</Link>
            {stories && <Link href="/stories">Stories</Link>}
            <a href="https://wildnomad.vercel.app" target="_blank" rel="noopener noreferrer">
              The app ↗
            </a>
          </nav>
          <SocialLinks />
        </footer>
      </body>
    </html>
  )
}
