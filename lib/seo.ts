import type { Metadata } from 'next'
import type { Media } from './model'
export const origin = process.env.SITE_URL || 'http://localhost:3000'
export const description =
  'A motorcycle journal by Muhammad Umer Zeeshan. Ride through Pakistan with photographs, field notes and interactive routes.'
export function meta(path: string, title: string, body?: string, cover?: Media): Metadata {
  const summary = body?.slice(0, 155) || description
  const images = [new URL(cover?.src || '/share', origin).href]
  return {
    title,
    description: summary,
    alternates: { canonical: path },
    openGraph: {
      title,
      description: summary,
      url: path,
      images,
      siteName: 'The Wild Nomad',
      type: 'website',
    },
    twitter: { title, description: summary, images, card: 'summary_large_image' },
  }
}
