import type { Metadata } from 'next';
import Link from 'next/link';
import { getGlossary, getReferences, getBookGuide, getManifest } from '@/lib/content';
import { SourceGuide } from '@/components/course/source-guide';
import { SourcesList } from '@/components/course/reference-text';
import { LibraryPageClient } from './page-client';

export const metadata: Metadata = {
  alternates: { canonical: '/library' },
  title: 'کتابخانه',
  description: 'کتاب و دفتر تمرین، واژه‌نامه و منابع مطالعاتی دوره جامع کارآفرینی.',
};

export default function LibraryPage() {
  const version = getManifest().contentVersion.replace(/[0-9]/g, digit => '۰۱۲۳۴۵۶۷۸۹'[Number(digit)]);
  const glossary = getGlossary();
  const references = getReferences();
  const bookGuide = getBookGuide();

  return (
    <div className="library-page mx-auto max-w-5xl px-4 py-8 sm:px-6 sm:py-12">
      <header className="library-heading">
        <p className="text-sm font-semibold text-primary">همراه مطالعه و اجرا</p>
        <h1 className="mt-2 text-3xl font-bold text-foreground">کتابخانه دوره</h1>
        <p className="mt-3 max-w-xl leading-7 text-muted-foreground">نسخه کامل کتاب را همراه داشته باشید، معنای یک واژه را پیدا کنید یا منبع یک مطلب را بیشتر بخوانید.</p>
        <nav aria-label="بخش‌های کتابخانه" className="library-jump-nav">
          <a href="#downloads">نسخه‌ی PDF</a><a href="#glossary">واژه‌نامه</a><a href="#guides">راهنما و پیوست‌ها</a><a href="#references">منابع</a>
        </nav>
      </header>

      <section id="downloads" className="library-section" aria-labelledby="downloads-heading">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3"><h2 id="downloads-heading" className="text-xl font-bold">کتاب و دفتر تمرین</h2><span className="rounded-full bg-secondary px-3 py-1 text-sm text-muted-foreground">نسخه {version}</span></div>
        <div className="rounded-2xl border border-border bg-card p-5 sm:p-6">
          <h3 className="font-semibold text-foreground">نسخه‌ی PDF به‌زودی در دسترس خواهد بود</h3>
          <p className="mt-2 leading-8 text-muted-foreground">فایل‌های PDF کتاب و دفتر تمرین در حال آماده‌سازی‌اند. تا آن زمان، متن کامل دوره و تمرین‌ها همین‌جا در دسترس شماست.</p>
          <div className="mt-4 flex flex-wrap gap-3">
            <Link href="/course" className="inline-flex min-h-11 items-center rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground">مطالعه‌ی دوره</Link>
            <Link href="/workbook" className="inline-flex min-h-11 items-center rounded-lg border border-border px-4 py-2 text-sm font-medium text-foreground">رفتن به دفتر تمرین</Link>
          </div>
        </div>
      </section>

      <section className="library-section"><LibraryPageClient terms={glossary} /></section>

      <section id="guides" className="library-section" aria-labelledby="guides-heading">
        <details className="library-collection">
          <summary><span><span id="guides-heading" className="library-collection-title">راهنما و پیوست‌های کتاب</span><span className="library-collection-description">روش استفاده، پرونده پیوسته، نقشه‌ها و نمودارهای آموزشی</span></span><span className="library-collection-action">مشاهده</span></summary>
          <div className="library-collection-content"><SourceGuide sections={bookGuide} /></div>
        </details>
      </section>

      <section id="references" className="library-section" aria-labelledby="refs-heading">
        <details className="library-collection">
          <summary><span><span id="refs-heading" className="library-collection-title">منابع و مطالعه بیشتر</span><span className="library-collection-description">فهرست مشترک دوره | {references.length.toLocaleString('fa-IR')} منبع</span></span><span className="library-collection-action">مشاهده</span></summary>
          <div className="library-collection-content"><p className="mb-2 text-sm leading-7 text-muted-foreground">این منابع پشتوانه بخش‌های مختلف دوره‌اند. در متن هر درس، نشان «منبع» شما را به مراجع همان مطلب می‌رساند.</p><SourcesList references={references} /></div>
        </details>
      </section>
    </div>
  );
}
