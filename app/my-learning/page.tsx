import type { Metadata } from 'next';
import { getAllChapterMetas } from '@/lib/content';
import { MyLearningPageClient } from './page-client';

export const metadata: Metadata = {
  alternates: { canonical: "/my-learning" },
  title: 'پیشرفت من',
  description: 'مشاهده پیشرفت یادگیری، برگه‌های تکمیل‌شده و فصل‌های خوانده‌شده.',
};

export default function MyLearningPage() {
  const chapters = getAllChapterMetas();

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
      <div className="mb-8">
        <h1 className="mb-2 text-3xl font-bold text-foreground">پیشرفت من</h1>
        <p className="text-muted-foreground">مسیر یادگیری و پیشرفت شما در دوره.</p>
        <div className="mt-3 rounded-lg bg-secondary/40 px-4 py-3 text-xs leading-5 text-muted-foreground">
          <strong className="text-foreground">حریم خصوصی:</strong> تمام داده‌های یادگیری روی همین مرورگر و دستگاه شما ذخیره می‌شوند و به هیچ سروری ارسال نمی‌شوند.
        </div>
      </div>
      <MyLearningPageClient chapters={chapters} />
    </div>
  );
}
