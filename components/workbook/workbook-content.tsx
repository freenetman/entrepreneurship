'use client';

import Link from 'next/link';
import { Suspense, useRef } from 'react';
import { usePathname, useSearchParams } from 'next/navigation';
import { readableTitle, toPersianNumber } from '@/lib/reading-units';
import { matchesWorksheetQuery } from '@/lib/workbook-presentation';
import type { ChapterMeta, WorksheetMeta } from '@/lib/types';
import { WorkbookFilters } from './workbook-filters';
import { WorksheetCard } from './worksheet-card';

interface Props { worksheets: WorksheetMeta[]; chapters: ChapterMeta[] }

function WorkbookContentInner({ worksheets, chapters }: Props) {
  const searchParams = useSearchParams();
  const pathname = usePathname();
  const resultsStart = useRef<HTMLDivElement>(null);
  const category = searchParams.get('category') ?? '';
  const chapter = searchParams.get('chapter') ?? '';
  const q = searchParams.get('q') ?? '';
  const filtered = worksheets.filter(worksheet =>
    (!category || worksheet.category === category) &&
    (!chapter || String(worksheet.chapterId) === chapter) && matchesWorksheetQuery(worksheet, q));
  const pageSize = 12;
  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const requested = Number(searchParams.get('page') || 1);
  const page = Math.min(totalPages, Number.isSafeInteger(requested) && requested > 0 ? requested : 1);
  const visible = filtered.slice((page - 1) * pageSize, page * pageSize);

  function changePage(next: number) {
    const params = new URLSearchParams(window.location.search);
    if (next === 1) params.delete('page'); else params.set('page', String(next));
    const suffix = params.toString();
    // All worksheet metadata is already local; retain browser Back/Forward
    // without requiring a new server component response for pagination.
    window.history.pushState(null, '', pathname + (suffix ? '?' + suffix : ''));
    resultsStart.current?.scrollIntoView({ behavior: 'instant', block: 'start' });
    resultsStart.current?.focus({ preventScroll: true });
  }

  return <>
    <div ref={resultsStart} tabIndex={-1} className="workbook-results-start"><WorkbookFilters chapters={chapters} total={worksheets.length} filtered={filtered.length} /></div>
    {filtered.length === 0 ? <div className="workbook-empty">
      <h2>تمرینی با این انتخاب‌ها پیدا نشد.</h2>
      <p>نام کوتاه‌تری جستجو کنید یا با «پاک کردن فیلترها» همه تمرین‌ها را ببینید.</p>
    </div> : chapters.map(item => {
      const items = visible.filter(worksheet => worksheet.chapterId === item.id);
      if (!items.length) return null;
      return <section key={item.id} className="workbook-chapter-group" aria-labelledby={'workbook-chapter-' + item.id}>
        <div className="workbook-chapter-heading">
          <div><p>فصل {toPersianNumber(item.id)}</p><h2 id={'workbook-chapter-' + item.id}>{readableTitle(item.title)}</h2></div>
          <Link href={'/course/' + item.slug}>مطالعه فصل</Link>
        </div>
        <div className="workbook-card-grid">{items.map(worksheet => <WorksheetCard key={worksheet.id} worksheet={worksheet} />)}</div>
      </section>;
    })}
    {filtered.length > pageSize && <nav className="workbook-pagination" aria-label="صفحه‌بندی تمرین‌ها">
      <button type="button" onClick={() => changePage(page - 1)} disabled={page === 1}>صفحه قبلی</button>
      <span aria-live="polite">صفحه {toPersianNumber(page)} از {toPersianNumber(totalPages)}</span>
      <button type="button" onClick={() => changePage(page + 1)} disabled={page === totalPages}>صفحه بعدی</button>
    </nav>}
  </>;
}

export function WorkbookContent(props: Props) {
  return <Suspense fallback={<p className="text-muted-foreground">در حال بارگذاری تمرین‌ها...</p>}><WorkbookContentInner {...props} /></Suspense>;
}
