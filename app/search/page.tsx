import { pageMetadata } from '@/lib/seo';
import type { Metadata } from 'next';
import { SearchPageClient } from './page-client';

export const metadata: Metadata = pageMetadata({
  path: "/search",
  title: "جستجو",
  description: "جستجو در تمام محتوای دوره، برگه‌های تمرین و واژه‌نامه.",
  index: false,
});

export default function SearchPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
      <h1 className="mb-6 text-2xl font-bold text-foreground">جستجو</h1>
      <SearchPageClient />
    </div>
  );
}
