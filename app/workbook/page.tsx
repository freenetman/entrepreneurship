import { pageMetadata } from '@/lib/seo';
import type { Metadata } from 'next';
import Link from 'next/link';
import { getAllChapterMetas, getAllWorksheetMetas, getWorkbookGuide } from '@/lib/content';
import { SourceGuide } from '@/components/course/source-guide';
import { toPersianNumber } from '@/lib/reading-units';
import { getChapterSeo } from '@/lib/seo-copy';
import { WorkbookPageClient } from './page-client';

export const metadata: Metadata = pageMetadata({
  path: "/workbook",
  title: "دفتر تمرین کارآفرینی؛ ۲۸۰ تمرین کاربردی",
  description: "۲۸۰ تمرین تعاملی کارآفرینی در ۱۶ فصل؛ برای سنجش ایده، طراحی مدل کسب‌وکار، بازاریابی، مالی و تصمیم‌گیری، با ذخیره‌ی پاسخ روی دستگاه شما.",
});

export default function WorkbookPage() {
  const worksheets = getAllWorksheetMetas();
  const chapters = getAllChapterMetas().map(chapter => ({ ...chapter, title: getChapterSeo(chapter).title }));
  return <div className="workbook-shell">
    <header className="workbook-intro">
      <div>
        <p className="workbook-eyebrow">{toPersianNumber(worksheets.length)} تمرین برای {toPersianNumber(chapters.length)} فصل</p>
        <h1>دفتر تمرین کارآفرینی</h1>
        <p>تمرین موردنیازتان را پیدا کنید، پاسخ‌ها را بنویسید و از همان‌جا ادامه دهید.</p>
      </div>
      <nav className="workbook-utilities" aria-label="راهنمای دفتر تمرین">
        <Link href="/library#downloads">نسخه‌ی PDF دفتر تمرین<span aria-hidden="true">↙</span></Link>
        <Link href="/about#data-management">ذخیره و انتقال پاسخ‌ها<span aria-hidden="true">←</span></Link>
      </nav>
    </header>
    <WorkbookPageClient worksheets={worksheets} chapters={chapters} />
    <details className="workbook-source-guide">
      <summary>راهنما، پروژه‌های فصل و مرورهای تلفیقی</summary>
      <SourceGuide sections={getWorkbookGuide()} />
    </details>
  </div>;
}
