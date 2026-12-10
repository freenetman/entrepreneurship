import Link from 'next/link';
import type { WorksheetMeta } from '@/lib/types';
import type { WorksheetStatus } from '@/lib/db';
import { getLearningStation } from '@/lib/learning-route';
import { worksheetCategoryLabels, worksheetLabel } from '@/lib/workbook-presentation';
import { worksheetState } from '@/lib/workbook-summary';

export function WorksheetCard({ worksheet, status, progressReady }: { worksheet: WorksheetMeta; status?: WorksheetStatus; progressReady: boolean }) {
  const state = progressReady ? worksheetState(status) : 'unknown';

  return (
    <Link href={'/workbook/' + worksheet.id} className="worksheet-card" data-workbook-card data-status={state} data-learning-stage={getLearningStation(worksheet.chapterId).id}>
      <div className="worksheet-card-meta">
        <span className="worksheet-number">{worksheetLabel(worksheet.id)}</span>
        <span className="worksheet-category" data-category={worksheet.category}>{worksheetCategoryLabels[worksheet.category]}</span>
      </div>
      <h3>{worksheet.title}</h3>
      <div className="worksheet-card-action">
        <span className="worksheet-card-status"><span aria-hidden="true" className="worksheet-status-symbol">{state === 'complete' ? '✓' : state === 'started' ? '◐' : '○'}</span>{state === 'complete' ? 'تکمیل‌شده' : state === 'started' ? 'در حال انجام' : state === 'new' ? 'شروع‌نشده' : 'تمرین تعاملی'}</span>
        <span className="worksheet-card-open">{state === 'complete' ? 'مرور پاسخ‌ها' : state === 'started' ? 'ادامه تمرین' : state === 'new' ? 'شروع تمرین' : 'باز کردن تمرین'}<span aria-hidden="true">←</span></span>
      </div>
    </Link>
  );
}
