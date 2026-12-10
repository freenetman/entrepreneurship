import type { NextConfig } from "next";
import { AGENT_LINKS, CONTENT_SIGNAL } from "./site-identity";
import { getSiteOrigin, isPublicSearchSite } from "./site-origin";

// Keep the site's routing policy independent of the hosting adapter's root
// next.config export shape. Both Next and the SEO tests use this same object.
export const siteNextConfig: NextConfig = {
  output: "standalone",
  poweredByHeader: false,
  compress: true,
  async headers() {
    return [
      {
        source: '/',
        headers: [
          { key: 'Link', value: AGENT_LINKS },
          // Next sets its own Vary header on App Router HTML. Disable shared
          // caching of this negotiated URL so HTML cannot mask Markdown.
          { key: 'Cache-Control', value: 'private, no-store' },
          { key: 'Content-Signal', value: CONTENT_SIGNAL },
        ],
      },
      ...(!isPublicSearchSite() ? [{
        source: '/:path*',
        headers: [{ key: 'X-Robots-Tag', value: 'noindex, follow' }],
      }] : []),
    ];
  },
  async redirects() {
    const origin = getSiteOrigin();
    const courseIndexRedirect = { source: '/course', destination: '/', permanent: true };
    if (!origin.startsWith('https://')) return [courseIndexRedirect];

    return [...(isPublicSearchSite(origin) ? [{
      source: '/:path*',
      has: [{ type: 'host' as const, value: 'www.iran-karafarin.com' }],
      destination: origin + '/:path*',
      permanent: true,
    }] : []), {
      source: '/:path*',
      has: [{ type: 'header', key: 'x-forwarded-proto', value: 'http' }],
      destination: `${origin}/:path*`,
      permanent: true,
    }, courseIndexRedirect];
  },
};
