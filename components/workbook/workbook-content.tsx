'use client';

import Link from 'next/link';
import { Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { usePathname, useSearchParams } from 'next/navigation';
import { readableTitle, toPersianNumber } from '@/lib/reading-units';
import { matchesWorksheetQuery } from '@/lib/workbook-presentation';
import type { ChapterMeta, WorksheetMeta } from '@/lib/types';
import type { WorksheetStatus } from '@/lib/db';
import { getLearningStation, learningStations } from '@/lib/learning-route';
import { buildWorkbookSummary, normalizeWorkbookStatusFilter, worksheetState } from '@/lib/workbook-summary';
import { WorkbookFilters } from './workbook-filters';
import { WorksheetCard } from './worksheet-card';
import { WorkbookOverview, type WorkbookProgressState } from './workbook-overview';

interface Props { worksheets: WorksheetMeta[]; chapters: ChapterMeta[] }

function WorkbookContentInner({ worksheets, chapters }: Props) {
  const searchParams = useSearchParams();
  const pathname = usePathname();
  const resultsStart = useRef<HTMLDivElement>(null);
  const [worksheetStatuses, setWorksheetStatuses] = useState<WorksheetStatus[]>([]);
  const [progressState, setProgressState] = useState<WorkbookProgressState>('loading');
  const [loadAttempt, setLoadAttempt] = useState(0);
  useEffect(() => {
    let active = true;
    let revision = 0;
    const load = async () => {
      const current = ++revision;
      try {
        const { getAllWorksheetStatuses } = await import('@/lib/db');
        const statuses = await getAllWorksheetStatuses();
        if (!active || current !== revision) return;
        setWorksheetStatuses(statuses);
        setProgressState('ready');
      } catch {
        if (active && current === revision) setProgressState('error');
      }
    };
    void load();
    window.addEventListener('focus', load);
    window.addEventListener('pageshow', load);
    return () => { active = false; window.removeEventListener('focus', load); window.removeEventListener('pageshow', load); };
  }, [loadAttempt]);
  const summary = useMemo(() => buildWorkbookSummary({ worksheets, worksheetStatuses }), [worksheets, worksheetStatuses]);
  const category = searchParams.get('category') ?? '';
  const stage = learningStations.find(item => item.id === searchParams.get('stage'));
  const selectedChapter = chapters.find(item => String(item.id) === searchParams.get('chapter') && (!stage || item.id >= stage.first && item.id <= stage.last));
  const chapter = selectedChapter ? String(selectedChapter.id) : '';
  const q = searchParams.get('q') ?? '';
  const statusFilter = normalizeWorkbookStatusFilter(searchParams.get('status'));
  const waitingForStatus = statusFilter !== 'all' && progressState !== 'ready';
  const filtered = worksheets.filter(worksheet =>
    (!category || worksheet.category === category) &&
    (!chapter || String(worksheet.chapterId) === chapter) &&
    (!stage || worksheet.chapterId >= stage.first && worksheet.chapterId <= stage.last) &&
    (statusFilter === 'all' || progressState !== 'ready' || worksheetState(summary.statusesById.get(worksheet.id)) === statusFilter) && matchesWorksheetQuery(worksheet, q));
  const pageSize = 12;
  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const requested = Number(searchParams.get('page') || 1);
  const page = Math.min(totalPages, Number.isSafeInteger(requested) && requested > 0 ? requested : 1);
  const visible = filtered.slice((page - 1) * pageSize, page * pageSize);

  function changeStage(next: string) {
    const params = new URLSearchParams(window.location.search);
    const nextStage = learningStations.find(item => item.id === next);
    params.delete('page');
    if (nextStage) {
      params.set('stage', nextStage.id);
      const selected = Number(params.get('chapter'));
      if (selected < nextStage.first || selected > nextStage.last) params.delete('chapter');
    } else {
      params.delete('stage');
      params.delete('chapter');
    }
    const suffix = params.toString();
    window.history.replaceState(null, '', pathname + (suffix ? '?' + suffix : ''));
  }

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
    <WorkbookOverview summary={summary} progressState={progressState} activeStage={stage?.id ?? ''} onStageChange={changeStage} onRetry={() => { setProgressState('loading'); setLoadAttempt(value => value + 1); }} onBrowseAll={() => {
      window.history.replaceState(null, '', pathname + '#workbook-filters');
      resultsStart.current?.scrollIntoView({ behavior: 'instant', block: 'start' });
      resultsStart.current?.focus({ preventScroll: true });
    }} />
    <div id="workbook-filters" ref={resultsStart} tabIndex={-1} className="workbook-results-start"><WorkbookFilters chapters={chapters} total={worksheets.length} filtered={waitingForStatus ? null : filtered.length} progressReady={progressState === 'ready'} /></div>
    {waitingForStatus ? <div className="workbook-empty" role="status"><h2>{progressState === 'loading' ? 'در حال خواندن وضعیت تمرین‌ها...' : 'فیلتر وضعیت در دسترس نیست.'}</h2><p>{progressState === 'loading' ? 'تمرین‌های انتخاب‌شده پس از بارگذاری نمایش داده می‌شوند.' : 'بارگذاری را دوباره امتحان کنید یا فیلترها را پاک کنید تا تمرین‌ها را ببینید.'}</p></div> : filtered.length === 0 ? <div className="workbook-empty">
      <h2>تمرینی با این انتخاب‌ها پیدا نشد.</h2>
      <p>نام کوتاه‌تری جستجو کنید یا با «پاک کردن فیلترها» همه تمرین‌ها را ببینید.</p>
    </div> : chapters.map(item => {
      const items = visible.filter(worksheet => worksheet.chapterId === item.id);
      if (!items.length) return null;
      const station = getLearningStation(item.id);
      return <section key={item.id} className="workbook-chapter-group" data-learning-stage={station.id} aria-labelledby={'workbook-chapter-' + item.id}>
        <div className="workbook-chapter-heading">
          <div><p>فصل {toPersianNumber(item.id)}<span aria-hidden="true"> | </span>{station.title}</p><h2 id={'workbook-chapter-' + item.id}>{readableTitle(item.title)}</h2></div>
          <Link href={'/course/' + item.slug}>مطالعه فصل</Link>
        </div>
        <div className="workbook-card-grid">{items.map(worksheet => <WorksheetCard key={worksheet.id} worksheet={worksheet} status={summary.statusesById.get(worksheet.id)} progressReady={progressState === 'ready'} />)}</div>
      </section>;
    })}
    {!waitingForStatus && filtered.length > pageSize && <nav className="workbook-pagination" aria-label="صفحه‌بندی تمرین‌ها">
      <button type="button" onClick={() => changePage(page - 1)} disabled={page === 1}>صفحه قبلی</button>
      <span aria-live="polite">صفحه {toPersianNumber(page)} از {toPersianNumber(totalPages)}</span>
      <button type="button" onClick={() => changePage(page + 1)} disabled={page === totalPages}>صفحه بعدی</button>
    </nav>}
  </>;
}

export function WorkbookContent(props: Props) {
  return <Suspense fallback={<p className="text-muted-foreground">در حال بارگذاری تمرین‌ها...</p>}><WorkbookContentInner {...props} /></Suspense>;
}
