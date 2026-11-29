'use client';

import dynamic from 'next/dynamic';
import type { Worksheet } from '@/lib/types';

const WorksheetForm = dynamic(
  () => import('@/components/workbook/worksheet-form').then((m) => m.WorksheetForm),
  { ssr: false, loading: () => <p className="text-sm text-muted-foreground py-8">در حال بارگذاری فرم...</p> }
);

export function WorksheetPageClient({ worksheet }: { worksheet: Worksheet }) {
  return <WorksheetForm key={worksheet.id} worksheet={worksheet} />;
}
