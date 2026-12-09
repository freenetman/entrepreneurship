export function getSiteOrigin(): string {
  const url = new URL(process.env.NEXT_PUBLIC_SITE_URL?.trim() || 'http://localhost:3000');
  const isLoopback = ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname);
  const validProtocol = url.protocol === 'https:' || (isLoopback && url.protocol === 'http:');

  if (!validProtocol || url.pathname !== '/' || url.search || url.hash || url.username || url.password) {
    throw new Error('NEXT_PUBLIC_SITE_URL must be an HTTPS origin without a path, query, fragment or credentials. HTTP is allowed for local loopback builds.');
  }

  return url.origin;
}

export const PUBLIC_SITE_ORIGIN = 'https://iran-karafarin.com';

/** Preview builds (including ka) must never be indexed as the public course. */
export function isPublicSearchSite(origin = getSiteOrigin()): boolean {
  return origin === PUBLIC_SITE_ORIGIN;
}
