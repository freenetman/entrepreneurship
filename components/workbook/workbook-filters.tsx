'use client';

import { useSearchParams, usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import type { ChapterMeta } from '@/lib/types';
import { readableTitle, toPersianNumber } from '@/lib/reading-units';

interface Props {
  chapters: ChapterMeta[];
  total: number;
  filtered: number;
}

export function WorkbookFilters({ chapters, total, filtered }: Props) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const category = searchParams.get('category') ?? '';
  const chapter = searchParams.get('chapter') ?? '';
  const q = searchParams.get('q') ?? '';
  const [searchInput, setSearchInput] = useState(q);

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
    params.delete('page');
    if (value) params.set(key, value); else params.delete(key);
    const suffix = params.toString();
    window.history.replaceState(null, '', pathname + (suffix ? '?' + suffix : ''));
  }

  function resetFilters() {
    setSearchInput('');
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
      <div className="workbook-controls">
        <label className="workbook-control">
          <span>فصل موردنظر</span>
          <span className="workbook-select">
            <select value={chapter} onChange={event => update('chapter', event.target.value)} aria-label="فیلتر فصل">
              <option value="">همه فصل‌ها</option>
              {chapters.map(item => <option key={item.id} value={item.id}>فصل {toPersianNumber(item.id)} | {readableTitle(item.title)}</option>)}
            </select>
            <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" aria-hidden="true"><path d="m5 7.5 5 5 5-5" strokeWidth="1.5" /></svg>
          </span>
        </label>
        <label className="workbook-control">
          <span>جستجو در تمرین‌ها</span>
          <input type="search" value={searchInput} onChange={event => {
            setSearchInput(event.target.value);
            update('q', event.target.value);
          }} placeholder="نام تمرین یا مثلاً تمرین ۱" aria-label="جستجو" />
        </label>
      </div>
      <div className="workbook-category-filters" role="group" aria-label="فیلتر دسته‌بندی">
        {categories.map(item => <button key={item.value} type="button" aria-pressed={category === item.value} onClick={() => update('category', item.value)}>{item.label}</button>)}
      </div>
      <div className="workbook-filter-summary">
        <p role="status">{toPersianNumber(filtered)} از {toPersianNumber(total)} تمرین</p>
        {(category || chapter || searchInput) && <button type="button" onClick={resetFilters}>پاک کردن فیلترها</button>}
      </div>
    </section>
  );
}
