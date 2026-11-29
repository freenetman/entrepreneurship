'use client';

import { Suspense, useRef } from 'react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { toPersianNumber } from '@/lib/reading-units';
import type { WorksheetMeta } from '@/lib/types';
import { WorkbookFilters } from './workbook-filters';
import { WorksheetCard } from './worksheet-card';

function WorkbookContentInner({ worksheets }: { worksheets: WorksheetMeta[] }) {
  const searchParams = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const resultsStart = useRef<HTMLDivElement>(null);
  const category = searchParams.get('category') ?? '';
  const chapter = searchParams.get('chapter') ?? '';
  const q = searchParams.get('q') ?? '';

  const filtered = worksheets.filter((ws) => {
    if (category && ws.category !== category) return false;
    if (chapter && String(ws.chapterId) !== chapter) return false;
    if (q && !ws.title.includes(q) && !ws.id.includes(q)) return false;
    return true;
  });
  const pageSize = 12;
  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const requested = Number(searchParams.get('page') || 1);
  const page = Math.min(totalPages, Number.isSafeInteger(requested) && requested > 0 ? requested : 1);
  const visible = filtered.slice((page - 1) * pageSize, page * pageSize);

  function changePage(next: number) {
    const params = new URLSearchParams(searchParams.toString());
    if (next === 1) params.delete('page'); else params.set('page', String(next));
    router.push(`${pathname}?${params.toString()}`, { scroll: false });
    resultsStart.current?.scrollIntoView({ behavior: 'instant', block: 'start' });
    resultsStart.current?.focus({ preventScroll: true });
  }

  return (
    <>
      <div ref={resultsStart} tabIndex={-1} className="scroll-mt-24"><WorkbookFilters total={worksheets.length} filtered={filtered.length} /></div>
      {filtered.length === 0 ? (
        <div className="rounded-xl border border-dashed border-border p-12 text-center">
          <p className="text-sm text-muted-foreground">برگه‌ای با این فیلترها یافت نشد.</p>
        </div>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {visible.map((ws) => (
            <WorksheetCard key={ws.id} worksheet={ws} />
          ))}
        </div>
      )}
      {filtered.length > pageSize && <nav className="mt-6 flex items-center justify-between gap-3 rounded-xl border border-border bg-card p-3" aria-label="صفحه‌بندی تمرین‌ها">
        <button type="button" onClick={() => changePage(page - 1)} disabled={page === 1} className="min-h-11 rounded-lg border border-border px-3 text-sm disabled:opacity-40">صفحه قبلی</button>
        <span className="text-sm text-muted-foreground" aria-live="polite">صفحه {toPersianNumber(page)} از {toPersianNumber(totalPages)}</span>
        <button type="button" onClick={() => changePage(page + 1)} disabled={page === totalPages} className="min-h-11 rounded-lg bg-primary px-3 text-sm text-primary-foreground disabled:opacity-40">صفحه بعدی</button>
      </nav>}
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
