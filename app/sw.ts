/// <reference lib="webworker" />
import { defaultCache } from '@serwist/next/worker';
import { Serwist, StaleWhileRevalidate, ExpirationPlugin } from 'serwist';

declare const self: ServiceWorkerGlobalScope & {
  __SW_MANIFEST: Array<{ url: string; revision: string | null }>;
};

const serwist = new Serwist({
  precacheEntries: [...self.__SW_MANIFEST, { url: '/~offline', revision: '1' }],
  skipWaiting: true,
  clientsClaim: true,
  navigationPreload: false,
  runtimeCaching: [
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
