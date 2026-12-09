import { pageMetadata } from '@/lib/seo';
import type { Metadata } from 'next';
import Link from 'next/link';

export const metadata: Metadata = pageMetadata({
  path: "/offline",
  title: "بدون اتصال",
  description: "راهنمای دسترسی به محتوای ذخیره‌شده‌ی دوره بدون اتصال اینترنت.",
  index: false,
});

export default function OfflinePage() {
  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center px-4 text-center">
      <div className="mb-6 grid h-16 w-16 place-items-center rounded-2xl bg-secondary">
        <svg xmlns="http://www.w3.org/2000/svg" width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className="text-muted-foreground" aria-hidden>
          <line x1="1" y1="1" x2="23" y2="23" />
          <path d="M16.72 11.06A10.94 10.94 0 0 1 19 12.55" />
          <path d="M5 12.55a10.94 10.94 0 0 1 5.17-2.39" />
          <path d="M10.71 5.05A16 16 0 0 1 22.56 9" />
          <path d="M1.42 9a15.91 15.91 0 0 1 4.7-2.88" />
          <path d="M8.53 16.11a6 6 0 0 1 6.95 0" />
          <line x1="12" y1="20" x2="12.01" y2="20" />
        </svg>
      </div>
      <h1 className="mb-3 text-2xl font-bold text-foreground">بدون اتصال اینترنت</h1>
      <p className="mb-2 max-w-sm text-sm leading-7 text-muted-foreground">
        در حال حاضر اتصال اینترنت در دسترس نیست.
      </p>
      <p className="mb-8 max-w-sm text-sm leading-7 text-muted-foreground">
        این صفحه در محتوای ذخیره‌شده موجود نیست. پس از اتصال به اینترنت، در صفحه‌ی «درباره» گزینه‌ی «آماده‌سازی آفلاین» را بزنید تا همه‌ی بخش‌ها ذخیره شوند.
      </p>
      <Link
        href="/"
        className="rounded-xl bg-primary px-5 py-2.5 text-sm font-medium text-primary-foreground transition-opacity hover:opacity-90"
      >
        بازگشت به صفحه اصلی
      </Link>
    </div>
  );
}
