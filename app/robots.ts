import type { MetadataRoute } from 'next';
import { getSiteOrigin, isPublicSearchSite } from '@/lib/site-origin';

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: '*',
      allow: '/',
      // Allow crawlers to read noindex on utility pages and preview deployments.
      disallow: ['/api/'],
    },
    ...(isPublicSearchSite() ? { sitemap: getSiteOrigin() + '/sitemap.xml' } : {}),
  };
}
