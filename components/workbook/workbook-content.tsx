'use client';

import { Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import type { WorksheetMeta } from '@/lib/types';
import { WorkbookFilters } from './workbook-filters';
import { WorksheetCard } from './worksheet-card';

function WorkbookContentInner({ worksheets }: { worksheets: WorksheetMeta[] }) {
  const searchParams = useSearchParams();
  const category = searchParams.get('category') ?? '';
  const chapter = searchParams.get('chapter') ?? '';
  const q = searchParams.get('q') ?? '';

  const filtered = worksheets.filter((ws) => {
    if (category && ws.category !== category) return false;
    if (chapter && String(ws.chapterId) !== chapter) return false;
    if (q && !ws.title.includes(q) && !ws.id.includes(q)) return false;
    return true;
  });

  return (
    <>
      <WorkbookFilters total={worksheets.length} filtered={filtered.length} />
      {filtered.length === 0 ? (
        <div className="rounded-xl border border-dashed border-border p-12 text-center">
          <p className="text-sm text-muted-foreground">برگه‌ای با این فیلترها یافت نشد.</p>
        </div>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {filtered.map((ws) => (
            <WorksheetCard key={ws.id} worksheet={ws} />
          ))}
        </div>
      )}
    </>
  );
}

export function WorkbookContent({ worksheets }: { worksheets: WorksheetMeta[] }) {
  return (
    <Suspense fallback={<p className="text-sm text-muted-foreground">در حال بارگذاری...</p>}>
      <WorkbookContentInner worksheets={worksheets} />
    </Suspense>
  );
}
