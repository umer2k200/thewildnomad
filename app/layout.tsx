import '@fontsource/barlow-condensed/latin-700.css'
import '@fontsource/barlow-condensed/latin-800.css'
import '@fontsource-variable/inter/index.css'
import '@fontsource/ibm-plex-mono/latin-500.css'
import './globals.css'
import './reader.css'
import './article.css'
import './features.css'
import Nav, { Brand } from '@/components/Nav'
import { demo } from '@/lib/data'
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
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <Nav />
        <main id="main">{children}</main>
        <footer>
          <div>
            <Brand />
            <p>
              Muhammad Umer Zeeshan
              <br />
              Motorcycle traveller · Pakistan
            </p>
            {demo && (
              <small>
                Local demo · Illustrative images, routes, dates and figures.{' '}
                <Link href="/admin">Editor ↗</Link>
              </small>
            )}
          </div>
          <nav aria-label="Footer">
            <Link href="/journey">My Journey</Link>
            <Link href="/stats">Stats</Link>
            <Link href="/bucket-list">Bucket List</Link>
            <Link href="/stories">Stories</Link>
            {process.env.NEXT_PUBLIC_SOCIAL_URL?.startsWith('https://') && (
              <a href={process.env.NEXT_PUBLIC_SOCIAL_URL}>Instagram ↗</a>
            )}
          </nav>
        </footer>
      </body>
    </html>
  )
}
