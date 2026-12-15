import type { MetadataRoute } from 'next'
import { demo } from '@/lib/data'
import { origin } from '@/lib/seo'
export const dynamic = 'force-dynamic'
export default function robots(): MetadataRoute.Robots {
  return demo || !process.env.SITE_URL
    ? { rules: { userAgent: '*', disallow: '/' } }
    : {
        rules: { userAgent: '*', allow: '/', disallow: ['/admin', '/api/', '/demo/'] },
        sitemap: new URL('/sitemap.xml', origin).href,
      }
}
