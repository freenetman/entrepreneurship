/// <reference lib="webworker" />
import { defaultCache } from '@serwist/next/worker';
import { Serwist, StaleWhileRevalidate, ExpirationPlugin } from 'serwist';

declare const self: ServiceWorkerGlobalScope & {
  __SW_MANIFEST: Array<{ url: string; revision: string | null }>;
};

// Old installations may still have the retired Word downloads in runtime caches.
// Remove only these files; keep learning pages and local answers intact.
const isRetiredDownload = (url: URL) => url.origin === self.location.origin && /^\/downloads\/(?:book|workbook)\.docx$/.test(url.pathname);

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

const serwist = new Serwist({
  precacheEntries: [...self.__SW_MANIFEST, { url: '/~offline', revision: '1' }],
  skipWaiting: true,
  clientsClaim: true,
  navigationPreload: false,
  runtimeCaching: [
    {
      matcher: ({ url }) => isRetiredDownload(url),
      handler: async () => new Response('این فایل دیگر برای دانلود در دسترس نیست.', {
        status: 410,
        headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' },
      }),
    },
    {
      matcher: /\/search-index\.json$/,
      handler: new StaleWhileRevalidate({
        cacheName: 'search-index',
        plugins: [new ExpirationPlugin({ maxAgeSeconds: 7 * 24 * 60 * 60 })],
      }),
    },
    ...defaultCache,
  ],
  fallbacks: { entries: [{ url: '/~offline', matcher: ({ request }) => request.destination === 'document' }] },
});

serwist.addEventListeners();
