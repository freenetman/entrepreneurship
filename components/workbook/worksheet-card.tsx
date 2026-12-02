'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import type { WorksheetMeta } from '@/lib/types';
import type { WorksheetStatus } from '@/lib/db';
import { toPersianNumber } from '@/lib/reading-units';
import { worksheetCategoryLabels, worksheetLabel } from '@/lib/workbook-presentation';

export function WorksheetCard({ worksheet }: { worksheet: WorksheetMeta }) {
  const [status, setStatus] = useState<WorksheetStatus>();

  useEffect(() => {
    let active = true;
    import('@/lib/db')
      .then(({ getWorksheetStatus }) => getWorksheetStatus(worksheet.id))
      .then(value => { if (active) setStatus(value ?? undefined); })
      .catch(() => {});
    return () => { active = false; };
  }, [worksheet.id]);

  return (
    <Link href={'/workbook/' + worksheet.id} className="worksheet-card" data-workbook-card data-status={status?.isComplete ? 'complete' : status ? 'started' : 'new'}>
      <div className="worksheet-card-meta">
        <span className="worksheet-number">{worksheetLabel(worksheet.id)}</span>
        <span className="worksheet-category" data-category={worksheet.category}>{worksheetCategoryLabels[worksheet.category]}</span>
      </div>
      <h3>{worksheet.title}</h3>
      <div className="worksheet-card-context">
        <span>فصل {toPersianNumber(worksheet.chapterId)}</span>
        {worksheet.estimatedMinutes && <span>{toPersianNumber(worksheet.estimatedMinutes)} دقیقه</span>}
      </div>
      <div className="worksheet-card-action">
        <span>{status?.isComplete ? 'مرور پاسخ‌ها' : status ? 'ادامه تمرین' : 'شروع تمرین'}</span>
        {status?.isComplete && <span className="worksheet-completed">تکمیل‌شده ✓</span>}
        {status && !status.isComplete && <span className="worksheet-started">شروع‌شده</span>}
      </div>
    </Link>
  );
}
