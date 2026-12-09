import { pageMetadata } from '@/lib/seo';
import type { Metadata } from 'next';
import Link from 'next/link';
import { getAllChapterMetas, getAllWorksheetMetas, getWorkbookGuide } from '@/lib/content';
import { SourceGuide } from '@/components/course/source-guide';
import { toPersianNumber } from '@/lib/reading-units';
import { WorkbookPageClient } from './page-client';

export const metadata: Metadata = pageMetadata({
  path: "/workbook",
  title: "دفتر تمرین کارآفرینی؛ ۲۸۰ تمرین کاربردی",
  description: "۲۸۰ تمرین تعاملی کارآفرینی در ۱۶ فصل؛ برای سنجش ایده، طراحی مدل کسب‌وکار، بازاریابی، مالی و تصمیم‌گیری، با ذخیره‌ی پاسخ روی دستگاه شما.",
});

export default function WorkbookPage() {
  const worksheets = getAllWorksheetMetas();
  const chapters = getAllChapterMetas();
  return <div className="workbook-shell">
    <header className="workbook-intro">
      <div>
        <p className="workbook-eyebrow">{toPersianNumber(worksheets.length)} تمرین برای {toPersianNumber(chapters.length)} فصل</p>
        <h1>دفتر تمرین کارآفرینی</h1>
        <p>یک فصل و یک تمرین انتخاب کنید؛ پاسخ‌هایتان را قدم‌به‌قدم بنویسید و هر زمان خواستید ادامه دهید.</p>
      </div>
      <div className="workbook-storage-note">
        <strong>پاسخ‌ها روی همین مرورگر می‌مانند.</strong>
        <p>برای انتقال به دستگاه دیگر یا نگهداری نسخه‌ی پشتیبان، از پاسخ‌ها خروجی بگیرید.</p>
        <Link href="/about#data-management">مدیریت داده‌ها و پشتیبان‌گیری</Link>
      </div>
    </header>
    <WorkbookPageClient worksheets={worksheets} chapters={chapters} />
    <details className="workbook-source-guide">
      <summary>راهنما، پروژه‌های فصل و مرورهای تلفیقی</summary>
      <SourceGuide sections={getWorkbookGuide()} />
    </details>
    <div className="workbook-download-note"><p>نوشتن روی کاغذ را ترجیح می‌دهید؟</p><Link href="/library#downloads">دانلود نسخه‌ی PDF دفتر تمرین</Link></div>
  </div>;
}
