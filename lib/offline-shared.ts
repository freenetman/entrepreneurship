export const OFFLINE_MANIFEST_URL = '/offline-manifest.json';
export const OFFLINE_FALLBACK_PATH = '/offline';
export const SERVICE_WORKER_BUILD_PATH = '.next/serwist/sw.js';
export const OFFLINE_CONTROL_CACHE = 'entrepreneurship-offline-control-v1';
export const OFFLINE_CACHE_PREFIX = 'entrepreneurship-offline-v1-';
export const OFFLINE_ACTIVE_KEY = '/__offline__/active';
export const OFFLINE_SAVED_MANIFEST_KEY = '/__offline__/manifest';
export const OFFLINE_DRAFT_KEY = '/__offline__/draft';

export interface OfflineEntry {
  url: string;
  revision: string;
  bytes: number;
  kind: 'page' | 'rsc' | 'asset';
  route?: string;
  // Raster downloads travel as plain text so hosting image optimizers cannot
  // change the bytes that the build manifest verifies. Cache keys stay public.
  transport?: {
    url: string;
    encoding: 'base64';
    contentType: string;
  };
}

export interface OfflineManifest {
  schema: 1;
  version: string;
  buildId: string;
  pageCount: number;
  entries: OfflineEntry[];
  totalBytes: number;
  estimatedTransferBytes: number;
}

export interface OfflinePointer {
  cacheName: string;
  savedAt: string;
  previousCacheName?: string;
}
