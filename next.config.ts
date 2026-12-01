import type { NextConfig } from "next";
import withSerwistInit from "@serwist/next";

const withSerwist = withSerwistInit({
  swSrc: "app/sw.ts",
  swDest: "public/sw.js",
  reloadOnOnline: false,
  // Full-course preparation is opt-in. Never add generated packages or PDFs to
  // the normal service-worker install/download performed for ordinary visitors.
  manifestTransforms: [async (entries) => ({
    manifest: entries.filter(({ url }) => !/^\/(?:offline-data|downloads)(?:\/|$)/.test(url)
      && url !== '/offline-manifest.json' && !/\.(?:pdf|docx|map)(?:\?|$)/i.test(url)),
    warnings: [],
  })],
  disable: process.env.NODE_ENV === "development",
});

const nextConfig: NextConfig = {
  output: "standalone",
  poweredByHeader: false,
  compress: true,
};

export default withSerwist(nextConfig);
