import type { Metadata } from 'next'
import type { Media } from './model'
const host = process.env.VERCEL_PROJECT_PRODUCTION_URL
export const origin = process.env.SITE_URL || (host ? 'https://' + host : 'http://localhost:3000')
export const description =
  'A motorcycle journal by Umer Zeeshan. Ride through Pakistan with photographs, field notes and interactive routes.'
export function meta(path: string, title: string, body?: string, cover?: Media): Metadata {
  const summary = body?.slice(0, 155) || description
  const still = cover?.kind === 'video' ? cover.poster : cover?.src
  const images = [new URL(still || '/share', origin).href]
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
