import { absoluteUrl, pageMetadata } from '@/lib/seo';
import { StructuredData } from '@/components/structured-data';
import { getChapterSeo } from '@/lib/seo-copy';
import type { Metadata } from 'next';
import Link from 'next/link';
import { getAllChapterMetas } from '@/lib/content';
import { DiscoveryIcon } from '@/components/site';

export const metadata: Metadata = pageMetadata({
  path: "/course",
  title: "سرفصل‌های آموزش کارآفرینی؛ از ایده تا کسب‌وکار",
  description: "دوره‌ی رایگان کارآفرینی فارسی در ۱۶ فصل؛ شناخت فرصت، مدل کسب‌وکار، بازاریابی، مالی، حقوق و نوشتن برنامه‌ی کسب‌وکار، همراه با تمرین.",
});

const groups = [
  { id: 'discover', first: 1, last: 4, title: 'شناخت و طراحی', description: 'مسیر را بشناسید، فرصت را بسنجید و مدل کسب‌وکار را طراحی کنید.', icon: 'discover' as const, tone: 'blue' },
  { id: 'market', first: 5, last: 8, title: 'بازار و تصمیم‌های مسئولانه', description: 'رقابت، قراردادها، اخلاق و فروش را کنار هم ببینید.', icon: 'market' as const, tone: 'teal' },
  { id: 'resources', first: 9, last: 12, title: 'روابط، پول و نوآوری', description: 'روابط و منابع مالی را مدیریت کنید و ایده را به نتیجه برسانید.', icon: 'resources' as const, tone: 'amber' },
  { id: 'grow', first: 13, last: 16, title: 'حفاظت، اداره و رشد', description: 'از دارایی‌ها محافظت کنید و برای اداره و رشد کسب‌وکار برنامه بسازید.', icon: 'grow' as const, tone: 'violet' },
];
const fa = (number: number) => String(number).replace(/[0-9]/g, (digit) => '۰۱۲۳۴۵۶۷۸۹'[Number(digit)]);

export default function CoursePage() {
  const chapters = getAllChapterMetas();
  return (
    <div className="discovery-page course-map-page">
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
        <div><p className="discovery-eyebrow">دوره جامع کارآفرینی؛ {fa(chapters.length)} فصل</p><h1>سرفصل‌های دوره‌ی کارآفرینی</h1><p className="discovery-intro">از ابتدا پیش بروید یا سراغ مسئله‌ای بروید که امروز با آن روبه‌رو هستید. هر فصل با مطالعه و تمرین همراه است.</p><div className="discovery-actions"><Link href="/course/chapter-01" className="discovery-button">شروع از فصل اول</Link><Link href="/my-learning" className="discovery-text-link">ادامه یادگیری من</Link><Link href="/library#downloads" className="discovery-text-link">دانلود کتاب PDF</Link></div></div>
        <form action="/search" method="get" className="course-map-search" role="search" aria-label="جستجو در محتوای دوره">
          <label htmlFor="course-search">موضوع مشخصی در ذهن دارید؟</label>
          <div><input id="course-search" type="search" name="q" placeholder="مثلاً اعتبارسنجی یا جریان نقدی" required /><button type="submit" aria-label="جستجو در محتوای دوره"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5" /><path d="m16 16 4.5 4.5" /></svg></button></div>
          <p>در درس‌ها، تمرین‌ها و واژه‌نامه جستجو کنید.</p>
        </form>
      </header>

      <nav className="course-map-jumps" aria-label="ایستگاه‌های مسیر یادگیری">
        {groups.map((group) => <a key={group.id} href={`#${group.id}`} data-tone={group.tone}><span className="course-map-jump-icon"><DiscoveryIcon name={group.icon} /></span><span>{group.title}<small>فصل‌های {fa(group.first)} تا {fa(group.last)}</small></span></a>)}
      </nav>

      <div className="course-map-groups">
        {groups.map((group) => <section key={group.id} id={group.id} className="course-map-group" data-tone={group.tone} aria-labelledby={`${group.id}-title`}>
          <div className="course-map-group-header"><span className="course-map-group-icon"><DiscoveryIcon name={group.icon} /></span><div><p>فصل‌های {fa(group.first)} تا {fa(group.last)}</p><h2 id={`${group.id}-title`}>{group.title}</h2></div><p className="course-map-group-description">{group.description}</p></div>
          <ol className="course-map-chapters" start={group.first}>
            {chapters.filter((chapter) => chapter.id >= group.first && chapter.id <= group.last).map((chapter) => <li key={chapter.id}>
              <Link href={`/course/${chapter.slug}`} className="course-map-chapter">
                <span className="course-map-chapter-number" aria-label={`فصل ${fa(chapter.id)}`}>{fa(chapter.id)}</span>
                <span className="course-map-chapter-copy"><h3>{getChapterSeo(chapter).title}</h3><span className="course-map-chapter-meta">{chapter.estimatedReadMinutes ? <span>حدود {fa(chapter.estimatedReadMinutes)} دقیقه مطالعه</span> : null}<span>{fa(chapter.worksheetCount)} برگه تمرین</span></span></span>
                <span className="course-map-chapter-open">مطالعه</span>
              </Link>
            </li>)}
          </ol>
        </section>)}
      </div>
      <aside className="course-map-practice"><span className="discovery-tool-icon"><DiscoveryIcon name="practice" /></span><div><h2>هر درس را روی مسئله خودتان امتحان کنید.</h2><p>تمرین‌های هر فصل را در دفتر تمرین پیدا کنید و تصمیم‌هایتان را ثبت کنید.</p></div><Link className="discovery-button discovery-button-secondary" href="/workbook">باز کردن دفتر تمرین</Link></aside>
    </div>
  );
}
