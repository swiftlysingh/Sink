export function resolveShortLinkOrigin(configured: string, fallback: string): string {
  const origin = new URL(configured || fallback)
  if (!['http:', 'https:'].includes(origin.protocol)
    || origin.username || origin.password || origin.pathname !== '/'
    || origin.search || origin.hash) {
    throw new Error('Short link origin must be an HTTP(S) origin without a path or credentials')
  }
  return origin.origin
}
