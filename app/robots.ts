import type { MetadataRoute } from 'next';
import { OFFLINE_FALLBACK_PATH } from '@/lib/offline-shared';

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? 'http://localhost:3000';

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: '*',
      allow: '/',
      disallow: ['/api/', OFFLINE_FALLBACK_PATH],
    },
    sitemap: `${siteUrl}/sitemap.xml`,
  };
}
