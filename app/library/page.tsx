import { absoluteUrl, pageMetadata } from '@/lib/seo';
import { StructuredData } from '@/components/structured-data';
import type { Metadata } from 'next';
import Link from 'next/link';
import { getGlossary, getReferences, getBookGuide, getManifest } from '@/lib/content';
import { SourceGuide } from '@/components/course/source-guide';
import { SourcesList } from '@/components/course/reference-text';
import { LibraryPageClient } from './page-client';
import { DownloadCard } from '@/components/library/download-card';

export const metadata: Metadata = pageMetadata({
  path: '/library',
  title: 'دانلود کتاب کارآفرینی و دفتر تمرین فارسی PDF',
  description: 'دانلود رایگان کتاب جامع کارآفرینی و دفتر تمرین نسخه‌ی ۲.۱؛ همراه با واژه‌نامه‌ی اصطلاحات، منابع و راهنمای مطالعه‌ی دوره‌ی فارسی.',
});

export default function LibraryPage() {
  const version = getManifest().contentVersion.replace(/[0-9]/g, digit => '۰۱۲۳۴۵۶۷۸۹'[Number(digit)]);
  const glossary = getGlossary();
  const references = getReferences();
  const bookGuide = getBookGuide();

  return (
    <div className="library-page mx-auto max-w-5xl px-4 py-8 sm:px-6 sm:py-12">
      <StructuredData data={{
        '@context': 'https://schema.org',
        '@type': 'CollectionPage',
        '@id': absoluteUrl('/library#library'),
        url: absoluteUrl('/library'),
        name: 'کتابخانه‌ی دوره‌ی کارآفرینی',
        inLanguage: 'fa',
        isPartOf: { '@id': absoluteUrl('/#website') },
        hasPart: [
          { '@type': 'Book', name: 'کتاب جامع کارآفرینی فارسی', inLanguage: 'fa', bookEdition: getManifest().contentVersion, numberOfPages: 254, isAccessibleForFree: true, url: absoluteUrl('/downloads/book.pdf'), encoding: { '@type': 'MediaObject', contentUrl: absoluteUrl('/downloads/book.pdf'), encodingFormat: 'application/pdf' } },
          { '@type': 'Book', name: 'دفتر تمرین جامع کارآفرینی', inLanguage: 'fa', bookEdition: getManifest().contentVersion, numberOfPages: 226, isAccessibleForFree: true, url: absoluteUrl('/downloads/workbook.pdf'), encoding: { '@type': 'MediaObject', contentUrl: absoluteUrl('/downloads/workbook.pdf'), encodingFormat: 'application/pdf' } },
        ],
      }} />
      <header className="library-heading">
        <p className="text-sm font-semibold text-primary">همراه مطالعه و اجرا</p>
        <h1 className="mt-2 text-3xl font-bold text-foreground">کتابخانه دوره</h1>
        <p className="mt-3 max-w-xl leading-7 text-muted-foreground">نسخه‌ی کامل کتاب و دفتر تمرین را همراه داشته باشید، معنای یک واژه را پیدا کنید یا منبع یک مطلب را بیشتر بخوانید.</p>
        <nav aria-label="بخش‌های کتابخانه" className="library-jump-nav">
          <a href="#downloads">نسخه‌ی PDF</a><a href="#glossary">واژه‌نامه</a><a href="#guides">راهنما و پیوست‌ها</a><a href="#references">منابع</a>
        </nav>
      </header>

      <section id="downloads" className="library-section" aria-labelledby="downloads-heading">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3"><h2 id="downloads-heading" className="text-xl font-bold">کتاب و دفتر تمرین</h2><span className="rounded-full bg-secondary px-3 py-1 text-sm text-muted-foreground">نسخه {version}</span></div>
        <div className="grid gap-4 sm:grid-cols-2">
          <DownloadCard title="کتاب جامع کارآفرینی فارسی" description="خودآموز کامل ۱۶ فصل، همراه با مثال، پروژه و پاسخ‌های تشریحی | ۲۵۴ صفحه" filename="book.pdf" fileType="PDF" href="/downloads/book.pdf" />
          <DownloadCard title="دفتر تمرین جامع کارآفرینی" description="۲۸۰ تمرین و پروژه‌های عملی ۱۶ فصل | ۲۲۶ صفحه" filename="workbook.pdf" fileType="PDF" href="/downloads/workbook.pdf" />
        </div>
        <p className="mt-4 text-sm leading-7 text-muted-foreground">دانلود رایگان، بدون ثبت‌نام. حجم کتاب ۵٫۶ و دفتر تمرین ۵٫۱ مگابایت است. فایل‌ها جداگانه دانلود می‌شوند و جزو بسته‌ی آماده‌سازی آفلاین سایت نیستند.</p>
        <div className="mt-4 flex flex-wrap gap-3">
          <Link href="/course" className="inline-flex min-h-11 items-center rounded-lg border border-border px-4 py-2 text-sm font-medium text-foreground">مطالعه‌ی آنلاین دوره</Link>
          <Link href="/workbook" className="inline-flex min-h-11 items-center rounded-lg border border-border px-4 py-2 text-sm font-medium text-foreground">دفتر تمرین آنلاین</Link>
        </div>
      </section>

      <section className="library-section"><LibraryPageClient terms={glossary} /></section>

      <section id="guides" className="library-section" aria-labelledby="guides-heading">
        <details className="library-collection">
          <summary><h2 className="flex w-full items-center justify-between gap-4" aria-labelledby="guides-heading"><span><span id="guides-heading" className="library-collection-title">راهنما و پیوست‌های کتاب</span><span className="library-collection-description">روش استفاده، پرونده پیوسته، نقشه‌ها و نمودارهای آموزشی</span></span><span className="library-collection-action">مشاهده</span></h2></summary>
          <div className="library-collection-content"><SourceGuide sections={bookGuide} headingLevel={3} /></div>
        </details>
      </section>

      <section id="references" className="library-section" aria-labelledby="refs-heading">
        <details className="library-collection">
          <summary><h2 className="flex w-full items-center justify-between gap-4" aria-labelledby="refs-heading"><span><span id="refs-heading" className="library-collection-title">منابع و مطالعه بیشتر</span><span className="library-collection-description">فهرست مشترک دوره | {references.length.toLocaleString('fa-IR')} منبع</span></span><span className="library-collection-action">مشاهده</span></h2></summary>
          <div className="library-collection-content"><p className="mb-2 text-sm leading-7 text-muted-foreground">این منابع پشتوانه بخش‌های مختلف دوره‌اند. در متن هر درس، نشان «منبع» شما را به مراجع همان مطلب می‌رساند.</p><SourcesList references={references} /></div>
        </details>
      </section>
    </div>
  );
}
