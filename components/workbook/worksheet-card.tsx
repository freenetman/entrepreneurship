'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import type { WorksheetMeta } from '@/lib/types';

function westernToPersian(num: number): string {
  return String(num).replace(/[0-9]/g, (d) => '۰۱۲۳۴۵۶۷۸۹'[parseInt(d)]);
}

function categoryLabel(cat: string): string {
  if (cat === 'core') return 'ضروری';
  if (cat === 'advanced') return 'تکمیلی';
  return 'اختیاری';
}

function categoryClass(cat: string): string {
  if (cat === 'core') return 'bg-primary/10 text-primary';
  if (cat === 'advanced') return 'bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300';
  return 'bg-secondary text-muted-foreground';
}

export function WorksheetCard({ worksheet }: { worksheet: WorksheetMeta }) {
  const [isComplete, setIsComplete] = useState(false);

  useEffect(() => {
    import('@/lib/db')
      .then(({ getWorksheetStatus }) => getWorksheetStatus(worksheet.id))
      .then((status) => {
        if (status?.isComplete) setIsComplete(true);
      })
      .catch(() => {});
  }, [worksheet.id]);

  return (
    <Link
      href={`/workbook/${worksheet.id}`}
      className="group flex flex-col gap-3 rounded-xl border border-border bg-card p-4 transition-all hover:border-primary/40 hover:shadow-sm"
    >
      <div className="flex items-start justify-between gap-2">
        <span className={`shrink-0 rounded-md px-2 py-0.5 text-xs font-bold ${categoryClass(worksheet.category)}`}>
          تمرین {westernToPersian(Number(worksheet.id.split('-')[2]))}
        </span>
        {isComplete && (
          <span className="rounded-full bg-green-100 px-2 py-0.5 text-xs font-medium text-green-700 dark:bg-green-900/40 dark:text-green-300">
            ✓ تکمیل‌شده
          </span>
        )}
      </div>

      <p className="flex-1 text-sm font-medium leading-7 text-foreground group-hover:text-primary">
        {worksheet.title}
      </p>

      <div className="flex items-center justify-between gap-2 text-xs text-muted-foreground">
        <div className="flex items-center gap-2">
          <span className="rounded-md border border-border px-1.5 py-0.5">
            فصل {westernToPersian(worksheet.chapterId)}
          </span>
          <span className={`rounded-md px-1.5 py-0.5 ${categoryClass(worksheet.category)} opacity-70`}>
            {categoryLabel(worksheet.category)}
          </span>
        </div>
        {worksheet.estimatedMinutes && (
          <span>{westernToPersian(worksheet.estimatedMinutes)} دقیقه</span>
        )}
      </div>
    </Link>
  );
}
