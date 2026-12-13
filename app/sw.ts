/// <reference lib="webworker" />
import { prefersMarkdown } from '../lib/markdown-accept';
import { defaultCache } from '@serwist/next/worker';
import { Serwist, StaleWhileRevalidate, ExpirationPlugin, NetworkFirst, Strategy, type SerwistPlugin } from 'serwist';
import {
  OFFLINE_ACTIVE_KEY, OFFLINE_CACHE_PREFIX, OFFLINE_CONTROL_CACHE, OFFLINE_FALLBACK_PATH, OFFLINE_MANIFEST_URL,
  OFFLINE_SAVED_MANIFEST_KEY, type OfflineEntry, type OfflineManifest, type OfflinePointer,
} from '../lib/offline-shared';

declare const self: ServiceWorkerGlobalScope & {
  __SW_MANIFEST: Array<{ url: string; revision: string | null }>;
};

// Old installations may still have the retired Word downloads in runtime caches.
// Remove only these files; keep learning pages and local answers intact.
const isRetiredDownload = (url: URL) => url.origin === self.location.origin && /^\/downloads\/(?:book|workbook)\.docx$/.test(url.pathname);

interface Snapshot {
  cache: Cache;
  manifest: OfflineManifest;
  pages: Map<string, OfflineEntry>;
  rsc: Map<string, OfflineEntry>;
  assets: Set<string>;
}

interface PreparedSnapshots { active: Snapshot | null; previousCacheName?: string }
let preparedSnapshots: Promise<PreparedSnapshots> | undefined;

async function loadSnapshot(cacheName: string): Promise<Snapshot | null> {
  if (!cacheName.startsWith(OFFLINE_CACHE_PREFIX) || !await caches.has(cacheName)) return null;
  const cache = await caches.open(cacheName);
  const savedManifest = await cache.match(OFFLINE_SAVED_MANIFEST_KEY);
  if (!savedManifest) return null;
  const manifest = await savedManifest.json() as OfflineManifest;
  if (manifest.schema !== 1 || !Array.isArray(manifest.entries)) return null;
  return {
    cache, manifest,
    pages: new Map(manifest.entries.filter(entry => entry.kind === 'page').map(entry => [entry.route ?? entry.url, entry])),
    rsc: new Map(manifest.entries.filter(entry => entry.kind === 'rsc' && entry.route).map(entry => [entry.route!, entry])),
    assets: new Set(manifest.entries.filter(entry => entry.kind === 'asset').map(entry => entry.url)),
  };
}

function getPreparedSnapshots(): Promise<PreparedSnapshots> {
  return preparedSnapshots ??= (async () => {
    try {
      if (!await caches.has(OFFLINE_CONTROL_CACHE)) return { active: null };
      const control = await caches.open(OFFLINE_CONTROL_CACHE);
      const response = await control.match(OFFLINE_ACTIVE_KEY);
      if (!response) return { active: null };
      const pointer = await response.json() as OfflinePointer;
      if (typeof pointer.cacheName !== 'string') return { active: null };
      return { active: await loadSnapshot(pointer.cacheName), previousCacheName: pointer.previousCacheName };
    } catch { return { active: null }; }
  })();
}

// Reconstructing the response leaves its URL empty, so Fetch uses the original
// requested route instead of the generated /offline-data/... download URL.
function snapshotResponse(response: Response, requestUrl: URL, rsc = false, page = false): Response {
  const headers = new Headers(response.headers);
  headers.delete('content-encoding');
  headers.delete('content-length');
  headers.delete('x-nextjs-postponed');
  headers.set('X-Offline-Source', 'complete-package');
  if (page) headers.set('Content-Type', 'text/html; charset=utf-8');
  if (rsc) {
    const params = new URLSearchParams(requestUrl.search);
    params.delete('_rsc');
    headers.set('Content-Type', 'text/x-component');
    headers.set('Cache-Control', 'no-store');
    headers.set('Vary', 'RSC');
    headers.set('x-nextjs-rewritten-path', requestUrl.pathname);
    headers.set('x-nextjs-rewritten-query', params.toString());
  }
  return new Response(response.body, { status: response.status, statusText: response.statusText, headers });
}

async function preparedResponse(request: Request): Promise<Response | undefined> {
  if (request.method !== 'GET' || request.headers.get('X-Offline-Prepare') === '1') return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  const { active, previousCacheName } = await getPreparedSnapshots();
  const route = url.pathname === '/' ? '/' : url.pathname.replace(/\/$/, '');
  if (active && request.headers.get('RSC') === '1' && active.rsc.has(route)) {
    const segment = request.headers.get('Next-Router-Segment-Prefetch');
    // A non-tree segment uses a different response schema. Explicitly miss it;
    // Next then obtains the complete route through its regular flight request.
    if (segment && segment !== '/_tree') return new Response(null, { status: 204, headers: { 'Content-Type': 'text/x-component' } });
    const entry = active.rsc.get(route)!;
    const response = await active.cache.match(entry.url, { ignoreVary: true });
    if (response?.ok) return snapshotResponse(response, url, true);
  }
  if (active && (request.mode === 'navigate' || request.destination === 'document')) {
    const entry = active.pages.get(route);
    if (entry) {
      const response = await active.cache.match(entry.url, { ignoreVary: true });
      if (response?.ok) return snapshotResponse(response, url, false, true);
    }
  }
  if (active?.assets.has(url.pathname)) {
    const response = await active.cache.match(url.pathname, { ignoreVary: true });
    if (response?.ok) return snapshotResponse(response, url);
  }
  // An old open tab may still lazy-load a previous build's immutable chunk.
  if (url.pathname.startsWith('/_next/static/') && previousCacheName?.startsWith(OFFLINE_CACHE_PREFIX) && await caches.has(previousCacheName)) {
    const previous = await caches.open(previousCacheName);
    const response = await previous.match(url.pathname, { ignoreVary: true });
    if (response?.ok) return snapshotResponse(response, url);
  }
}

self.addEventListener('message', event => {
  if (event.data?.type === 'OFFLINE_PACKAGE_CHANGED') preparedSnapshots = undefined;
});

// This listener precedes Serwist's precache route as well as its runtime routes:
// preparation must inspect actual network bytes, never an old fallback response.
self.addEventListener('fetch', event => {
  const url = new URL(event.request.url);
  if (url.origin === self.location.origin && (event.request.headers.get('X-Offline-Prepare') === '1' || url.pathname === OFFLINE_MANIFEST_URL)) {
    event.respondWith(fetch(event.request, { cache: 'no-store' }));
    event.stopImmediatePropagation();
  }
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    for (const name of await caches.keys()) {
      const cache = await caches.open(name);
      for (const request of await cache.keys()) {
        if (isRetiredDownload(new URL(request.url))) await cache.delete(request);
      }
    }
  })());
});

let serwist: Serwist;
async function offlineDocument(request: Request): Promise<Response | undefined> {
  if (request.destination !== 'document' && request.mode !== 'navigate') return;
  const { active } = await getPreparedSnapshots();
  const response = await active?.cache.match(OFFLINE_FALLBACK_PATH, { ignoreVary: true });
  return response?.ok ? snapshotResponse(response, new URL(request.url), false, true) : await serwist.matchPrecache(OFFLINE_FALLBACK_PATH);
}
const snapshotPlugin: SerwistPlugin = {
  // Keep the normal cache's current resources while online. The package supplies
  // missing assets when ordinary runtime caches have been evicted.
  cachedResponseWillBeUsed: async ({ request, cachedResponse }) => cachedResponse ?? await preparedResponse(request),
  fetchDidSucceed: async ({ request, response }) => response.status >= 500
    ? await preparedResponse(request) ?? response : response,
  handlerDidError: async ({ request }) => await preparedResponse(request) ?? await offlineDocument(request),
};
const snapshotNetworkPlugin: SerwistPlugin = {
  ...snapshotPlugin,
  // NetworkFirst reaches this hook after its timeout as well as a failed fetch,
  // even when navigator.onLine still reports true. Prefer a complete route from
  // one build over an arbitrary state-dependent RSC response in a runtime cache.
  cachedResponseWillBeUsed: async ({ request, cachedResponse }) => await preparedResponse(request) ?? cachedResponse,
};
const snapshotRuntime = defaultCache.map(entry => {
  const handler = entry.handler;
  if (!(handler instanceof Strategy)) return entry;
  if (handler instanceof NetworkFirst) return {
    ...entry,
    handler: new NetworkFirst({
      cacheName: handler.cacheName, plugins: [...handler.plugins, snapshotNetworkPlugin],
      fetchOptions: handler.fetchOptions, matchOptions: handler.matchOptions, networkTimeoutSeconds: 3,
    }),
  };
  handler.plugins.push(snapshotPlugin);
  return entry;
});
const buildEntries = self.__SW_MANIFEST;
const fallbackRevision = buildEntries.find(entry => /\/_buildManifest\.js$/.test(entry.url))?.url ?? 'offline-shell-v2';

serwist = new Serwist({
  precacheEntries: [...buildEntries, { url: OFFLINE_FALLBACK_PATH, revision: fallbackRevision }],
  skipWaiting: true,
  clientsClaim: true,
  navigationPreload: false,
  runtimeCaching: [
    {
      // The homepage's Markdown representation must bypass cached HTML snapshots.
      matcher: ({ url, request }) => url.origin === self.location.origin &&
        (url.pathname === '/index.md' || (url.pathname === '/' && prefersMarkdown(request.headers.get('Accept')))),
      handler: async ({ request }) => fetch(request),
    },
    {
      // Analytics configuration and Google tags are never part of offline caches.
      matcher: ({ url }) => (url.origin === self.location.origin && url.pathname === '/api/analytics-config') || /(?:^|\.)(?:googletagmanager\.com|google-analytics\.com|analytics\.google\.com|doubleclick\.net)$/.test(url.hostname),
      handler: async ({ request }) => fetch(request, { cache: 'no-store' }),
    },
    {
      matcher: ({ url }) => isRetiredDownload(url),
      handler: async () => new Response('این فایل دیگر برای دانلود در دسترس نیست.', {
        status: 410,
        headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' },
      }),
    },
    {
      // PDF and companion ZIP downloads are explicit network requests, not app-shell pages
      // or resources in the offline course package. Never return HTML as a file.
      matcher: ({ url }) => url.origin === self.location.origin && /^\/downloads\/(?:(?:book|workbook)\.pdf|hamrah-(?:personal|advanced)\.zip|hamrah-resources\/.+)$/.test(url.pathname),
      handler: async ({ request }) => {
        try {
          return await fetch(request);
        } catch {
          return new Response('برای دانلود این فایل به اینترنت متصل شوید.', {
            status: 503,
            headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' },
          });
        }
      },
    },
    {
      matcher: /\/search-index\.json$/,
      handler: new StaleWhileRevalidate({
        cacheName: 'search-index',
        plugins: [new ExpirationPlugin({ maxAgeSeconds: 7 * 24 * 60 * 60 }), snapshotPlugin],
      }),
    },
    ...snapshotRuntime,
  ],
  fallbacks: { entries: [{ url: OFFLINE_FALLBACK_PATH, matcher: ({ request }) => request.destination === 'document' }] },
});

// Precached URLs match before runtime routes. A complete package remains usable
// even if those ordinary caches have been evicted or replaced during an update.
serwist.precacheStrategy.plugins.push({
  // An old snapshot must never satisfy installation of a new precache revision.
  handlerDidError: async (context) => context.event.type === 'fetch'
    ? snapshotPlugin.handlerDidError?.(context) : undefined,
});
serwist.addEventListeners();
