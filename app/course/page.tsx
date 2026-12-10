import { absoluteUrl, pageMetadata } from '@/lib/seo';
import { StructuredData } from '@/components/structured-data';
import { getChapterSeo } from '@/lib/seo-copy';
import type { Metadata } from 'next';
import Link from 'next/link';
import { getAllChapterMetas } from '@/lib/content';
import { LearningAtlas } from '@/components/course/learning-atlas';
import { PageTitle } from '@/components/page-title';
import './atlas-course.css';

export const metadata: Metadata = pageMetadata({
  path: "/course",
  title: "سرفصل‌های آموزش کارآفرینی؛ از ایده تا کسب‌وکار",
  description: "دوره‌ی رایگان کارآفرینی در ۱۶ فصل؛ شناخت فرصت، مدل کسب‌وکار، بازاریابی، مالی، حقوق و نوشتن برنامه‌ی کسب‌وکار، همراه با تمرین.",
});

const fa = (number: number) => String(number).replace(/[0-9]/g, (digit) => '۰۱۲۳۴۵۶۷۸۹'[Number(digit)]);

export default function CoursePage() {
  const chapters = getAllChapterMetas();
  return (
    <div className="discovery-page course-map-page atlas-course-page">
      <StructuredData data={{
        '@context': 'https://schema.org',
        '@type': 'CollectionPage',
        '@id': absoluteUrl('/course#course'),
        url: absoluteUrl('/course'),
        name: 'دوره‌ی جامع کارآفرینی',
        inLanguage: 'fa',
        isAccessibleForFree: true,
        isPartOf: { '@id': absoluteUrl('/#website') },
        mainEntity: {
          '@type': 'ItemList',
          itemListElement: chapters.map((chapter, index) => ({
            '@type': 'ListItem', position: index + 1,
            name: getChapterSeo(chapter).title,
            url: absoluteUrl('/course/' + chapter.slug),
          })),
        },
      }} />
      <header className="course-map-header">
        <div className="atlas-course-intro">
          <p className="discovery-eyebrow">{fa(chapters.length)} فصل برای شناختن، آزمودن و ساختن</p>
          <PageTitle icon="discover">سرفصل‌های دوره‌ی کارآفرینی</PageTitle>
          <p className="discovery-intro">هر گام را باز کنید و فصل موردنیازتان را انتخاب کنید. اگر تازه شروع می‌کنید، از فصل اولِ گام نخست پیش بروید.</p>
          <div className="discovery-actions">
            <Link href="/my-learning" className="discovery-text-link">ادامه‌ی یادگیری من</Link>
          </div>
        </div>
        <form action="/search" method="get" className="course-map-search" role="search" aria-label="جستجو در محتوای دوره">
          <label htmlFor="course-search">موضوع مشخصی در ذهن دارید؟</label>
          <div>
            <input id="course-search" type="search" name="q" placeholder="مثلاً اعتبارسنجی یا جریان نقدی" required />
            <button type="submit" aria-label="جستجو در محتوای دوره">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5" /><path d="m16 16 4.5 4.5" /></svg>
            </button>
          </div>
          <p>در درس‌ها، تمرین‌ها و واژه‌نامه جستجو کنید.</p>
        </form>
      </header>

      <LearningAtlas variant="course" />

      <aside className="course-map-practice">
        <div>
          <h2>هر درس را روی مسئله‌ی خودتان امتحان کنید.</h2>
          <p>تمرین‌های هر فصل را در دفتر تمرین پیدا کنید و تصمیم‌هایتان را ثبت کنید.</p>
        </div>
        <Link className="discovery-button discovery-button-secondary" href="/workbook">باز کردن دفتر تمرین</Link>
      </aside>
    </div>
  );
}
