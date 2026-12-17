import type { NextConfig } from 'next'
const config: NextConfig = {
  devIndicators: false,
  poweredByHeader: false,
  serverExternalPackages: ['sharp', '@aws-sdk/client-s3'],
  async redirects() {
    return [
      { source: '/expeditions', destination: '/journey?view=rides', permanent: true },
      { source: '/stats', destination: '/#log', permanent: false },
      { source: '/bucket-list', destination: '/', permanent: false },
    ]
  },
  async headers() {
    return [
      {
        source: '/admin/:path*',
        headers: [
          { key: 'X-Robots-Tag', value: 'noindex, nofollow' },
          { key: 'Cache-Control', value: 'private, no-store' },
        ],
      },
      { source: '/demo/:path*', headers: [{ key: 'X-Robots-Tag', value: 'noindex' }] },
      { source: '/journal-media/:path*', headers: [{ key: 'X-Robots-Tag', value: 'noindex' }] },
      {
        source: '/:path*',
        headers: [
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          { key: 'X-Frame-Options', value: 'DENY' },
        ],
      },
    ]
  },
}
export default config
