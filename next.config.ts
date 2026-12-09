import { rmSync } from "node:fs";
import type { NextConfig } from "next";
import { PHASE_PRODUCTION_BUILD } from "next/constants";
import { siteNextConfig } from "./lib/next-site-config";

export default function config(phase: string): NextConfig {
  if (phase === PHASE_PRODUCTION_BUILD) {
    if (!process.env.NEXT_PUBLIC_SITE_URL?.trim()) {
      throw new Error('Set NEXT_PUBLIC_SITE_URL to the deployment origin before building. Use http://localhost:3000 for a local build.');
    }
    // Older builds wrote these generated files to public. Let the route own /sw.js.
    rmSync('public/sw.js', { force: true });
    rmSync('public/sw.js.map', { force: true });
  }

  return siteNextConfig;
}
