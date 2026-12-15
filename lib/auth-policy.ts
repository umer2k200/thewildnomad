export const localHost = (host: string) => /^(localhost|127\.0\.0\.1|\[::1\])(:[0-9]+)?$/.test(host)
export function canPreview(demo: boolean, env: string, host: string) {
  return demo && env === 'development' && localHost(host)
}
export function validOrigin(req: Request, demo: boolean, site?: string) {
  const origin = req.headers.get('Origin')
  const host = req.headers.get('host') || ''
  if (!origin) return false
  try {
    return (
      new URL(origin).host === host &&
      (demo ? localHost(host) : !!site && new URL(site).origin === origin)
    )
  } catch {
    return false
  }
}
export const allowedOwner = (user?: string, owner?: string) => !!user && !!owner && user === owner
