'use client';

import dynamic from 'next/dynamic';
import type { WorksheetMeta } from '@/lib/types';

const WorkbookContent = dynamic(
  () => import('@/components/workbook/workbook-content').then((m) => m.WorkbookContent),
  { ssr: false, loading: () => <p className="text-sm text-muted-foreground py-8">در حال بارگذاری...</p> }
);

export function WorkbookPageClient({ worksheets }: { worksheets: WorksheetMeta[] }) {
  return <WorkbookContent worksheets={worksheets} />;
}
