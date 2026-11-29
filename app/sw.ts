import { defaultCache } from '@serwist/next/worker';
import { Serwist } from 'serwist';

declare const self: ServiceWorkerGlobalScope & {
  __SW_MANIFEST: Array<{ url: string; revision: string | null }>;
};

const serwist = new Serwist({
  precacheEntries: self.__SW_MANIFEST,
  skipWaiting: true,
  clientsClaim: true,
  navigationPreload: false,
  runtimeCaching: [
    ...defaultCache,
    {
      matcher: /\/search-index\.json$/,
      handler: 'StaleWhileRevalidate' as const,
      options: {
        cacheName: 'search-index',
        expiration: { maxAgeSeconds: 7 * 24 * 60 * 60 },
      },
    },
  ],
  fallbacks: { document: '/~offline' },
});

serwist.addEventListeners();
