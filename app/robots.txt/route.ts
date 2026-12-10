import { CONTENT_SIGNAL } from '@/lib/site-identity';
import { getSiteOrigin, isPublicSearchSite } from '@/lib/site-origin';

export const dynamic = 'force-static';

export function GET() {
  const origin = getSiteOrigin();
  // Crawlers may fetch HTML noindex on utilities and preview deployments.
  const lines = ['User-agent: *', 'Allow: /', 'Disallow: /api/', 'Content-Signal: ' + CONTENT_SIGNAL];
  if (isPublicSearchSite(origin)) lines.push('', 'Sitemap: ' + origin + '/sitemap.xml');

  return new Response(lines.join('\n') + '\n', {
    headers: { 'Content-Type': 'text/plain; charset=utf-8' },
  });
}
