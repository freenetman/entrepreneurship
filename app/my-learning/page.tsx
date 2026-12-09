import { pageMetadata } from '@/lib/seo';
import type { Metadata } from 'next';
import Link from 'next/link';
import { getAllChapterMetas } from '@/lib/content';
import { MyLearningPageClient } from './page-client';

export const metadata: Metadata = pageMetadata({
  path: "/my-learning",
  title: "پیشرفت من",
  description: "مشاهده‌ی پیشرفت یادگیری، برگه‌های تکمیل‌شده و فصل‌های خوانده‌شده.",
  index: false,
});

export default function MyLearningPage() {
  const chapters = getAllChapterMetas();

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
      <div className="mb-8">
        <h1 className="mb-2 text-3xl font-bold text-foreground">پیشرفت من</h1>
        <p className="text-muted-foreground">مسیر یادگیری و پیشرفت شما در دوره.</p>
        <div id="app-and-data" className="mt-3 flex scroll-mt-24 flex-wrap items-center justify-between gap-x-4 rounded-lg bg-secondary/40 px-4 py-2 text-sm leading-7 text-muted-foreground">
          <p>داده‌های یادگیری فقط روی همین مرورگر و دستگاه ذخیره می‌شوند.</p>
          <Link href="/about#app-and-data" className="inline-flex min-h-11 items-center rounded-sm font-medium text-primary underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring">نصب و مدیریت داده‌ها</Link>
        </div>
      </div>
      <MyLearningPageClient chapters={chapters} />
    </div>
  );
}
