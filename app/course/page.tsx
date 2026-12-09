import { absoluteUrl, pageMetadata } from '@/lib/seo';
import { StructuredData } from '@/components/structured-data';
import { getChapterSeo } from '@/lib/seo-copy';
import type { Metadata } from 'next';
import Link from 'next/link';
import { getAllChapterMetas } from '@/lib/content';
import { learningStations } from '@/lib/learning-route';
import { LearningAtlas } from '@/components/course/learning-atlas';
import './atlas-course.css';

export const metadata: Metadata = pageMetadata({
  path: "/course",
  title: "سرفصل‌های آموزش کارآفرینی؛ از ایده تا کسب‌وکار",
  description: "دوره‌ی رایگان کارآفرینی فارسی در ۱۶ فصل؛ شناخت فرصت، مدل کسب‌وکار، بازاریابی، مالی، حقوق و نوشتن برنامه‌ی کسب‌وکار، همراه با تمرین.",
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
        name: 'دوره‌ی جامع کارآفرینی فارسی',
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
          <h1>سرفصل‌های دوره‌ی کارآفرینی</h1>
          <p className="discovery-intro">از ابتدا پیش بروید یا سراغ مسئله‌ای بروید که امروز با آن روبه‌رو هستید. هر فصل با مطالعه و تمرین همراه است.</p>
          <div className="discovery-actions">
            <Link href="/course/chapter-01" className="discovery-button">شروع از فصل اول</Link>
            <Link href="/my-learning" className="discovery-text-link">ادامه‌ی یادگیری من</Link>
            <Link href="/library#downloads" className="discovery-text-link">دانلود کتاب PDF</Link>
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

      <LearningAtlas anchorBase="" className="course-map-jumps" />

      <div className="course-map-groups">
        {learningStations.map((station, index) => (
          <section key={station.id} id={station.id} className="course-map-group" aria-labelledby={`${station.id}-title`}>
            <div className="course-map-group-header">
              <p className="atlas-station-position">ایستگاه {fa(index + 1)} <span aria-hidden="true">/</span> فصل‌های {fa(station.first)} تا {fa(station.last)}</p>
              <h2 id={`${station.id}-title`}>{station.title}</h2>
              <p className="atlas-station-question">{station.question}</p>
              <p className="course-map-group-description">{station.description}</p>
            </div>
            <ol className="course-map-chapters" start={station.first}>
              {chapters.filter((chapter) => chapter.id >= station.first && chapter.id <= station.last).map((chapter) => (
                <li key={chapter.id}>
                  <Link href={`/course/${chapter.slug}`} className="course-map-chapter">
                    <span className="course-map-chapter-number" aria-label={`فصل ${fa(chapter.id)}`}>{fa(chapter.id)}</span>
                    <span className="course-map-chapter-copy">
                      <h3>{getChapterSeo(chapter).title}</h3>
                      <span className="course-map-chapter-meta">
                        {chapter.estimatedReadMinutes ? <span>حدود {fa(chapter.estimatedReadMinutes)} دقیقه مطالعه</span> : null}
                        <span>{fa(chapter.worksheetCount)} برگه تمرین</span>
                      </span>
                    </span>
                    <span className="course-map-chapter-open">مطالعه</span>
                  </Link>
                </li>
              ))}
            </ol>
          </section>
        ))}
      </div>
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
