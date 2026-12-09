import { rmSync } from "node:fs";
import type { NextConfig } from "next";
import { PHASE_PRODUCTION_BUILD } from "next/constants";
import withSerwistInit from "@serwist/next";
import { SERVICE_WORKER_BUILD_PATH } from "./lib/offline-shared";
import { getSiteOrigin } from "./lib/site-origin";

const withSerwist = withSerwistInit({
  swSrc: "app/sw.ts",
  swDest: SERVICE_WORKER_BUILD_PATH,
  reloadOnOnline: false,
  // Full-course preparation is opt-in. Never add generated packages or PDFs to
  // the normal service-worker install/download performed for ordinary visitors.
  // Serwist adds files from its public scan after applying manifest transforms.
  globPublicPatterns: [
    "!(offline-data|downloads|offline-manifest.json|*.pdf|*.docx|*.map)",
    "!(offline-data|downloads)/**/!(*.pdf|*.docx|*.map)",
  ],
  manifestTransforms: [async (entries) => ({
    manifest: entries.filter(({ url }) => !/^\/(?:offline-data|downloads)(?:\/|$)/.test(url)
      && url !== '/offline-manifest.json' && !/\.(?:pdf|docx|map)(?:\?|$)/i.test(url)),
    warnings: [],
  })],
  disable: process.env.NODE_ENV === "development",
});

const nextConfig: NextConfig = {
  output: "standalone",
  outputFileTracingIncludes: {
    "/sw.js": [SERVICE_WORKER_BUILD_PATH],
  },
  poweredByHeader: false,
  compress: true,
  async redirects() {
    const origin = getSiteOrigin();
    if (!origin.startsWith('https://')) return [];

    return [{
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

  return withSerwist(nextConfig);
}
