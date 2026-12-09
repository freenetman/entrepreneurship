import { rmSync } from "node:fs";
import type { NextConfig } from "next";
import { PHASE_PRODUCTION_BUILD } from "next/constants";
import { getSiteOrigin, isPublicSearchSite } from "./lib/site-origin";

const nextConfig: NextConfig = {
  output: "standalone",
  poweredByHeader: false,
  compress: true,
  async headers() {
    return isPublicSearchSite() ? [] : [{
      source: '/:path*',
      headers: [{ key: 'X-Robots-Tag', value: 'noindex, follow' }],
    }];
  },
  async redirects() {
    const origin = getSiteOrigin();
    if (!origin.startsWith('https://')) return [];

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
    }];
  },
};

export default function config(phase: string): NextConfig {
  if (phase === PHASE_PRODUCTION_BUILD) {
    if (!process.env.NEXT_PUBLIC_SITE_URL?.trim()) {
      throw new Error('Set NEXT_PUBLIC_SITE_URL to the deployment origin before building. Use http://localhost:3000 for a local build.');
    }
    // Older builds wrote these generated files to public. Let the route own /sw.js.
    rmSync('public/sw.js', { force: true });
    rmSync('public/sw.js.map', { force: true });
  }

  return nextConfig;
}
