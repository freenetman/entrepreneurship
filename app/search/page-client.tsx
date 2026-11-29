'use client';

import dynamic from 'next/dynamic';

const SearchInterface = dynamic(
  () => import('@/components/search/search-interface').then((m) => m.SearchInterface),
  { ssr: false, loading: () => <p className="py-8 text-sm text-muted-foreground">در حال بارگذاری...</p> }
);

export function SearchPageClient() {
  return <SearchInterface />;
}
