import type { MetadataRoute } from 'next';
import { OFFLINE_FALLBACK_PATH } from '@/lib/offline-shared';
import { getSiteOrigin } from '@/lib/site-origin';

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: '*',
      allow: '/',
      disallow: ['/api/', OFFLINE_FALLBACK_PATH],
    },
    sitemap: `${getSiteOrigin()}/sitemap.xml`,
  };
}
