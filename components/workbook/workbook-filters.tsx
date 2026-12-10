'use client';

import { useSearchParams, usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import type { ChapterMeta } from '@/lib/types';
import { readableTitle, toPersianNumber } from '@/lib/reading-units';
import { learningStations } from '@/lib/learning-route';
import { normalizeWorkbookStatusFilter, type WorkbookSummary } from '@/lib/workbook-summary';
import { DiscoveryIcon } from '@/components/site';

const steps = ['گام اول', 'گام دوم', 'گام سوم', 'گام چهارم'];

interface Props {
  chapters: ChapterMeta[];
  summary: WorkbookSummary;
  onStageChange: (stage: string) => void;
  total: number;
  filtered: number | null;
  progressReady: boolean;
}

export function WorkbookFilters({ chapters, total, filtered, progressReady, summary, onStageChange }: Props) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const category = searchParams.get('category') ?? '';
  const stage = learningStations.find(item => item.id === searchParams.get('stage'));
  const selectedChapter = chapters.find(item => String(item.id) === searchParams.get('chapter') && (!stage || item.id >= stage.first && item.id <= stage.last));
  const chapter = selectedChapter ? String(selectedChapter.id) : '';
  const activeStage = stage?.id ?? '';
  const ready = progressReady;
  const fa = toPersianNumber;
  const count = (value: number) => ready ? fa(value) : '—';
  const selectionLabel = selectedChapter ? `فصل ${fa(selectedChapter.id)}` : stage ? steps[learningStations.indexOf(stage)] : 'همه‌ی گام‌ها و فصل‌ها';
  const q = searchParams.get('q') ?? '';
  const status = normalizeWorkbookStatusFilter(searchParams.get('status'));
  const [searchInput, setSearchInput] = useState(q);
  const activeExtraFilters = Number(Boolean(q)) + Number(Boolean(category)) + Number(status !== 'all');
  const [filtersOpen, setFiltersOpen] = useState(activeExtraFilters > 0);

  useEffect(() => {
    // A linked search or browser-history restoration must expose its active controls.
    if (q || category || status !== 'all') setFiltersOpen(true);
  }, [q, category, status]);

  useEffect(() => {
    // App Router updates searchParams in a transition. An older URL render must
    // not overwrite keystrokes already reflected in the browser's current URL.
    const currentQuery = new URLSearchParams(window.location.search).get('q') ?? '';
    if (currentQuery === q) setSearchInput(q);
  }, [q]);

  useEffect(() => {
    // Back/Forward may return to the query from before a pending transition.
    const restoreInput = () => setSearchInput(new URLSearchParams(window.location.search).get('q') ?? '');
    window.addEventListener('popstate', restoreInput);
    return () => window.removeEventListener('popstate', restoreInput);
  }, []);

  function update(key: string, value: string) {
    // Keep filters in the URL without requesting a server render per keystroke.
    const params = new URLSearchParams(window.location.search);
    const currentStage = learningStations.find(item => item.id === params.get('stage'));
    if (key === 'chapter' && value && currentStage && (Number(value) < currentStage.first || Number(value) > currentStage.last)) return;
    params.delete('page');
    if (value) params.set(key, value); else params.delete(key);
    const suffix = params.toString();
    window.history.replaceState(null, '', pathname + (suffix ? '?' + suffix : ''));
  }

  function resetFilters() {
    setSearchInput('');
    setFiltersOpen(false);
    window.history.replaceState(null, '', pathname);
  }

  const categories = [
    { value: '', label: 'همه تمرین‌ها' },
    { value: 'core', label: 'ضروری' },
    { value: 'advanced', label: 'تکمیلی' },
    { value: 'optional', label: 'اختیاری' },
  ];

  return (
    <section className="workbook-filter-panel" aria-label="انتخاب تمرین">
      <details className="workbook-scope-details">
        <summary><span className="workbook-search-summary-title"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/></svg>انتخاب گام و فصل</span><span className="workbook-search-summary-state"><span>{selectionLabel}</span><svg viewBox="0 0 20 20" fill="none" stroke="currentColor" aria-hidden="true"><path d="m5 7.5 5 5 5-5" strokeWidth="1.5" /></svg></span></summary>
        <div className="workbook-search-content workbook-scope-content">
    <div className="workbook-stages-heading"><h2>تمرین‌های کدام گام؟</h2><button type="button" onClick={() => onStageChange('')} aria-pressed={!activeStage}>همه‌ی گام‌ها</button></div>
    <div className="workbook-stage-grid" role="group" aria-label="انتخاب گام یادگیری">
      {summary.stages.map(({ station: item, totals: stageTotals }, index) => <button key={item.id} type="button" className="workbook-stage-button" data-learning-stage={item.id} aria-pressed={activeStage === item.id} onClick={() => onStageChange(activeStage === item.id ? '' : item.id)}>
        <span className="workbook-stage-top"><span>{steps[index]}</span><DiscoveryIcon name={item.id} /></span>
        <span className="workbook-stage-title">{item.title}</span>
        <span className="workbook-stage-range">فصل {fa(item.first)} تا {fa(item.last)}</span>
        <span className="workbook-stage-progress"><span data-workbook-stage-complete>{count(stageTotals.completed)}</span> از <span data-workbook-stage-total>{fa(stageTotals.total)}</span> تمرین تکمیل‌شده</span>
        <span className="workbook-stage-track" aria-hidden="true"><span style={{ width: `${ready && stageTotals.total ? stageTotals.completed / stageTotals.total * 100 : 0}%` }} /></span>
      </button>)}
    </div>
      <div className="workbook-chapter-selector" aria-labelledby="workbook-chapter-selector-title">
        <div className="workbook-chapter-selector-heading">
          <div><h2 id="workbook-chapter-selector-title">فصل موردنظرتان را انتخاب کنید</h2><p aria-live="polite">{selectedChapter ? `فصل ${toPersianNumber(selectedChapter.id)} | ${readableTitle(selectedChapter.title)}` : stage ? `همه‌ی فصل‌های ${stage.title}` : 'تمرین‌های همه‌ی فصل‌ها نمایش داده می‌شوند.'}</p></div>
          <button type="button" className="workbook-all-chapters" data-workbook-all-chapters aria-pressed={!chapter} onClick={() => update('chapter', '')}>همه فصل‌ها</button>
        </div>
        <div className="workbook-chapter-grid" role="group" aria-label="انتخاب فصل">
          {learningStations.map((item, index) => {
            const disabled = Boolean(stage && stage.id !== item.id);
            const step = ['گام اول', 'گام دوم', 'گام سوم', 'گام چهارم'][index];
            return <div key={item.id} className="workbook-chapter-cluster" role="group" aria-label={`فصل‌های ${step}`} data-learning-stage={item.id} data-disabled={disabled || undefined}>
              <span className="workbook-chapter-group-label">{step}</span>
              <div className="workbook-chapter-numbers">
                {chapters.filter(value => value.id >= item.first && value.id <= item.last).map(value => <button key={value.id} type="button" className="workbook-chapter-number" data-workbook-chapter={value.id} aria-label={`فصل ${toPersianNumber(value.id)} | ${readableTitle(value.title)}`} title={readableTitle(value.title)} aria-pressed={chapter === String(value.id)} disabled={disabled} onClick={() => update('chapter', String(value.id))}>{toPersianNumber(value.id)}</button>)}
              </div>
            </div>;
          })}
        </div>
      </div>
        </div>
      </details>
      <details className="workbook-search-details" open={filtersOpen} onToggle={event => setFiltersOpen(event.currentTarget.open)}>
        <summary><span className="workbook-search-summary-title"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" aria-hidden="true"><path d="M4 7h16M4 17h16" /><circle cx="9" cy="7" r="2" fill="var(--card)" /><circle cx="15" cy="17" r="2" fill="var(--card)" /></svg>جستجو و فیلترهای بیشتر</span><span className="workbook-search-summary-state">{activeExtraFilters > 0 && <span>{toPersianNumber(activeExtraFilters)} فیلتر فعال</span>}<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" aria-hidden="true"><path d="m5 7.5 5 5 5-5" strokeWidth="1.5" /></svg></span></summary>
        <div className="workbook-search-content">
          <div className="workbook-controls">
        <label className="workbook-control workbook-search-control">
          <span>جستجو در تمرین‌ها</span>
          <input type="search" value={searchInput} onChange={event => {
            setSearchInput(event.target.value);
            update('q', event.target.value);
          }} placeholder="نام تمرین یا مثلاً تمرین ۱" aria-label="جستجو" />
        </label>
        <label className="workbook-control">
          <span>وضعیت تمرین</span>
          <span className="workbook-select"><select value={status === 'all' ? '' : status} onChange={event => update('status', event.target.value)} aria-label="فیلتر وضعیت" disabled={!progressReady}>
            <option value="">همه وضعیت‌ها</option><option value="new">شروع‌نشده</option><option value="started">در حال انجام</option><option value="complete">تکمیل‌شده</option>
          </select><svg viewBox="0 0 20 20" fill="none" stroke="currentColor" aria-hidden="true"><path d="m5 7.5 5 5 5-5" strokeWidth="1.5" /></svg></span>
        </label>
      </div>
          <div className="workbook-category-filters" role="group" aria-label="فیلتر دسته‌بندی">
        <span className="workbook-filter-label">نوع تمرین</span>
        {categories.map(item => <button key={item.value} type="button" aria-pressed={category === item.value} onClick={() => update('category', item.value)}>{item.label}</button>)}
          </div>
        </div>
      </details>
      <div className="workbook-filter-summary">
        <p role="status">{filtered === null ? 'در انتظار وضعیت ذخیره‌شده' : `${toPersianNumber(filtered)} از ${toPersianNumber(total)} تمرین`}</p>
        {(category || chapter || searchInput || stage || status !== 'all') && <button type="button" onClick={resetFilters}>پاک کردن فیلترها</button>}
      </div>
    </section>
  );
}
