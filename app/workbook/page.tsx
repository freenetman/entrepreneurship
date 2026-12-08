import type { Metadata } from 'next';
import Link from 'next/link';
import { getAllChapterMetas, getAllWorksheetMetas, getWorkbookGuide } from '@/lib/content';
import { SourceGuide } from '@/components/course/source-guide';
import { toPersianNumber } from '@/lib/reading-units';
import { WorkbookPageClient } from './page-client';
import { brandSocialImage } from '@/lib/brand';

export const metadata: Metadata = {
  alternates: { canonical: '/workbook' },
  title: 'دفتر تمرین',
  description: '۲۸۰ تمرین تعاملی برای تبدیل یادگیری به خروجی عملی. شامل تمرین‌های ضروری، تکمیلی و اختیاری.',
  openGraph: { title: 'دفتر تمرین | دانش برای ساختن', description: '۲۸۰ تمرین تعاملی برای تبدیل یادگیری به خروجی عملی.', images: [brandSocialImage] },
};

export default function WorkbookPage() {
  const worksheets = getAllWorksheetMetas();
  const chapters = getAllChapterMetas();
  return <div className="workbook-shell">
    <header className="workbook-intro">
      <div>
        <p className="workbook-eyebrow">{toPersianNumber(worksheets.length)} تمرین برای {toPersianNumber(chapters.length)} فصل</p>
        <h1>دفتر تمرین</h1>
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
