'use client';

import { Suspense, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { loadSearchIndex, search } from '@/lib/search';
import type { SearchDocument } from '@/lib/types';
import { plainText } from '@/lib/content-presentation';

type FuseResult = { item: SearchDocument; score?: number };

function typeLabel(type: SearchDocument['type']): string {
  switch (type) {
    case 'chapter': return 'فصل';
    case 'section': return 'بخش';
    case 'worksheet': return 'برگه تمرین';
    case 'glossary': return 'واژه‌نامه';
  }
}

function typeColor(type: SearchDocument['type']): string {
  switch (type) {
    case 'chapter': return 'bg-primary/10 text-primary';
    case 'section': return 'bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300';
    case 'worksheet': return 'bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300';
    case 'glossary': return 'bg-secondary text-muted-foreground';
  }
}

function SearchInterfaceInner() {
  const searchParams = useSearchParams();
  const urlQuery = searchParams.get('q') ?? '';
  const [query, setQuery] = useState(urlQuery);
  const [typeFilter, setTypeFilter] = useState<SearchDocument['type'] | undefined>();
  const [results, setResults] = useState<FuseResult[]>([]);
  const [indexLoaded, setIndexLoaded] = useState(false);
  const [indexError, setIndexError] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    loadSearchIndex().then(() => setIndexLoaded(true)).catch(() => setIndexError(true));
  }, []);

  useEffect(() => {
    // Ignore an older App Router transition when newer keystrokes are already
    // reflected in the browser URL.
    const currentQuery = new URLSearchParams(window.location.search).get('q') ?? '';
    if (currentQuery === urlQuery) setQuery(urlQuery);
  }, [urlQuery]);

  useEffect(() => {
    const restoreQuery = () => setQuery(new URLSearchParams(window.location.search).get('q') ?? '');
    window.addEventListener('popstate', restoreQuery);
    return () => window.removeEventListener('popstate', restoreQuery);
  }, []);

  useEffect(() => {
    if (!indexLoaded) return;
    if (query.trim()) {
      setResults(search(query, typeFilter) as FuseResult[]);
    } else {
      setResults([]);
    }
  }, [query, typeFilter, indexLoaded]);

  const handleSearch = (q: string) => {
    setQuery(q);
    const params = new URLSearchParams(window.location.search);
    if (q) params.set('q', q);
    else params.delete('q');
    const suffix = params.toString();
    // Search runs against the local index; changing its query needs no server render.
    window.history.replaceState(null, '', '/search' + (suffix ? '?' + suffix : ''));
  };

  const filters: { value: SearchDocument['type'] | undefined; label: string }[] = [
    { value: undefined, label: 'همه' },
    { value: 'chapter', label: 'فصل‌ها' },
    { value: 'worksheet', label: 'برگه‌های تمرین' },
    { value: 'glossary', label: 'واژه‌نامه' },
  ];

  return (
    <div className="space-y-6">
      {indexError && <p role="alert">بارگذاری جستجو انجام نشد. اتصال را بررسی و صفحه را تازه کنید.</p>}
      {/* Search input */}
      <div className="relative">
        <input
          ref={inputRef}
          autoFocus
          type="search"
          value={query}
          onChange={(e) => handleSearch(e.target.value)}
          placeholder="جستجو در دوره..."
          className="w-full rounded-xl border border-border bg-card px-4 py-3 text-base focus:outline-none focus:ring-2 focus:ring-ring"
          aria-label="جستجو"
        />
        {!indexLoaded && (
          <span className="absolute end-4 top-1/2 -translate-y-1/2 text-xs text-muted-foreground">
            در حال بارگذاری...
          </span>
        )}
      </div>

      {/* Type filters */}
      <div className="flex flex-wrap gap-2" role="group" aria-label="فیلتر نوع نتیجه">
        {filters.map((f) => (
          <button
            key={String(f.value)}
            onClick={() => setTypeFilter(f.value)}
            className={`rounded-full px-4 py-1.5 text-sm font-medium transition-colors ${
              typeFilter === f.value
                ? 'bg-primary text-primary-foreground'
                : 'bg-secondary text-muted-foreground hover:bg-secondary/80 hover:text-foreground'
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>

      {/* Results */}
      {query.trim() && (
        <div>
          <p className="mb-4 text-sm text-muted-foreground">
            {results.length > 0
              ? `${String(results.length).replace(/[0-9]/g, (d) => '۰۱۲۳۴۵۶۷۸۹'[parseInt(d)])} نتیجه برای «${query}»`
              : 'نتیجه‌ای یافت نشد'}
          </p>
          <div className="space-y-3">
            {results.map((result) => (
              <Link
                key={result.item.id}
                href={result.item.url}
                className="flex flex-col gap-2 rounded-xl border border-border bg-card p-4 transition-colors hover:border-primary/40"
              >
                <div className="flex items-center gap-2">
                  <span className={`rounded-md px-2 py-0.5 text-xs font-medium ${typeColor(result.item.type)}`}>
                    {typeLabel(result.item.type)}
                  </span>
                  {result.item.chapterId && (
                    <span className="text-xs text-muted-foreground">
                      فصل {String(result.item.chapterId).replace(/[0-9]/g, (d) => '۰۱۲۳۴۵۶۷۸۹'[parseInt(d)])}
                    </span>
                  )}
                </div>
                <p className="font-medium text-foreground">{plainText(result.item.title)}</p>
                {result.item.body && (
                  <p className="text-sm leading-6 text-muted-foreground line-clamp-2">
                    {plainText(result.item.body).substring(0, 150)}
                  </p>
                )}
              </Link>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

export function SearchInterface() {
  return (
    <Suspense fallback={<p className="text-sm text-muted-foreground">در حال بارگذاری...</p>}>
      <SearchInterfaceInner />
    </Suspense>
  );
}
