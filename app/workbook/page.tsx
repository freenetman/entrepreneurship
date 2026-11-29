import type { Metadata } from 'next';
import { getAllWorksheetMetas, getWorkbookGuide } from '@/lib/content';
import { SourceGuide } from '@/components/course/source-guide';
import { WorkbookPageClient } from './page-client';

export const metadata: Metadata = {
  alternates: { canonical: "/workbook" },
  title: 'دفتر تمرین',
  description: '۲۸۰ برگه تمرین تعاملی برای تبدیل یادگیری به خروجی عملی. شامل برگه‌های ضروری، تکمیلی و اختیاری.',
  openGraph: {
    title: 'دفتر تمرین | دانش برای ساختن',
    description: '۲۸۰ برگه تمرین تعاملی برای تبدیل یادگیری به خروجی عملی.',
  },
};

function westernToPersian(num: number): string {
  return String(num).replace(/[0-9]/g, (d) => '۰۱۲۳۴۵۶۷۸۹'[parseInt(d)]);
}

export default function WorkbookPage() {
  const worksheets = getAllWorksheetMetas();
  const core = worksheets.filter((w) => w.category === 'core').length;
  const advanced = worksheets.filter((w) => w.category === 'advanced').length;
  const optional = worksheets.filter((w) => w.category === 'optional').length;

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <div className="mb-8">
        <h1 className="mb-3 text-3xl font-bold text-foreground sm:text-4xl">دفتر تمرین</h1>
        <p className="mb-5 text-lg leading-8 text-muted-foreground">
          برگه‌های تمرین تعاملی برای تبدیل دانش به عمل. پاسخ‌ها روی مرورگر شما ذخیره می‌شوند.
        </p>
        <div className="flex flex-wrap gap-3">
          <span className="rounded-full bg-primary/10 px-3 py-1.5 text-sm font-medium text-primary">
            {westernToPersian(core)} ضروری
          </span>
          <span className="rounded-full bg-blue-100 px-3 py-1.5 text-sm font-medium text-blue-700 dark:bg-blue-900/40 dark:text-blue-300">
            {westernToPersian(advanced)} تکمیلی
          </span>
          <span className="rounded-full bg-secondary px-3 py-1.5 text-sm font-medium text-muted-foreground">
            {westernToPersian(optional)} اختیاری
          </span>
          <span className="rounded-full border border-border px-3 py-1.5 text-sm text-muted-foreground">
            جمع: {westernToPersian(worksheets.length)} برگه
          </span>
        </div>
      </div>
      <details className="mb-6 rounded-xl border border-border bg-card p-4">
        <summary className="min-h-11 cursor-pointer content-center font-semibold">راهنما، پروژه‌های فصل و مرورهای تلفیقی</summary>
        <div className="mt-3"><SourceGuide sections={getWorkbookGuide()} /></div>
      </details>
      <WorkbookPageClient worksheets={worksheets} />
    </div>
  );
}
