import type { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'دانشی برای ساختن | دوره جامع کارآفرینی',
    short_name: 'کارآفرینی',
    description: ' مجموعه آموزشی مستقل و رایگان کارآفرینی',
    start_url: '/',
    display: 'standalone',
    background_color: '#fbfcfb',
    theme_color: '#106a64',
    lang: 'fa',
    dir: 'rtl',
    orientation: 'portrait',
    categories: ['education'],
    icons: [
      { src: '/icons/hope-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
      { src: '/icons/hope-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
      { src: '/icons/hope-maskable-192.png', sizes: '192x192', type: 'image/png', purpose: 'maskable' },
      { src: '/icons/hope-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
  };
}
