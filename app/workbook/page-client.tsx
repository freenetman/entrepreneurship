'use client';

import type { ChapterMeta, WorksheetMeta } from '@/lib/types';
import { WorkbookContent } from '@/components/workbook/workbook-content';

export function WorkbookPageClient({ worksheets, chapters }: { worksheets: WorksheetMeta[]; chapters: ChapterMeta[] }) {
  return <WorkbookContent worksheets={worksheets} chapters={chapters} />;
}
