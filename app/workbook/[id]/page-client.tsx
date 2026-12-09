'use client';

import dynamic from 'next/dynamic';
import type { Worksheet } from '@/lib/types';

const WorksheetForm = dynamic(
  () => import('@/components/workbook/worksheet-form').then((m) => m.WorksheetForm)
);

export function WorksheetPageClient({ worksheet }: { worksheet: Worksheet }) {
  return <WorksheetForm key={worksheet.id} worksheet={worksheet} />;
}
