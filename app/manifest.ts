import type { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'دانش برای ساختن | دوره جامع کارآفرینی',
    short_name: 'کارآفرینی',
    description: 'یک مجموعه آموزشی مستقل و رایگان برای یادگیری کارآفرینی',
    start_url: '/',
    display: 'standalone',
    background_color: '#f5f8fc',
    theme_color: '#245b91',
    lang: 'fa',
    dir: 'rtl',
    orientation: 'portrait',
    categories: ['education'],
    icons: [
      { src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
      { src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
  };
}
