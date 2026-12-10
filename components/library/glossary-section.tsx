'use client';

import Link from 'next/link';
import { Suspense, useCallback, useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import type { GlossaryTerm } from '@/lib/types';
import { filterGlossaryTerms, glossaryAnchor } from '@/lib/glossary-presentation';

function westernToPersian(num: number): string {
  return String(num).replace(/[0-9]/g, (d) => '۰۱۲۳۴۵۶۷۸۹'[parseInt(d)]);
}

// Only URL synchronization may suspend during prerendering. Definitions and controls
// render outside this boundary so the complete glossary is in the initial HTML.
function GlossaryQuerySync({ onRequest }: { onRequest: (term: string) => void | (() => void) }) {
  const searchParams = useSearchParams();
  const requestedTerm = searchParams.get('term') ?? '';
  useEffect(() => onRequest(requestedTerm), [requestedTerm, onRequest]);
  return null;
}

export function GlossarySection({ terms }: { terms: GlossaryTerm[] }) {
  const root = useRef<HTMLDivElement>(null);
  const [search, setSearch] = useState('');

  // Existing search links continue to focus a requested term after hydration.
  const requestTerm = useCallback((requestedTerm: string) => {
    setSearch(requestedTerm);
    if (!requestedTerm || window.location.hash !== '#glossary') return;
    const frame = requestAnimationFrame(() => {
      root.current?.scrollIntoView({ block: 'start', behavior: 'instant' });
      root.current?.focus({ preventScroll: true });
    });
    return () => cancelAnimationFrame(frame);
  }, []);

  const filtered = filterGlossaryTerms(terms, search);

  return (
    <div ref={root} tabIndex={-1} id="glossary" className="library-glossary scroll-mt-24">
      <Suspense fallback={null}><GlossaryQuerySync onRequest={requestTerm} /></Suspense>
      <div className="library-panel-heading">
        <div><h2>واژه‌نامه</h2><p>اصطلاح موردنظرتان را جستجو کنید.</p></div>
        <span className="library-count">
          {westernToPersian(terms.length)} واژه
        </span>
      </div>

      {/* Search input */}
      <label className="library-glossary-search">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5" /><path d="m16 16 4.5 4.5" /></svg>
        <input
        type="search"
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        aria-label="جستجو در واژه‌نامه"
        placeholder="جستجو در واژه‌نامه..."
      />
      </label>

      {/* Terms list */}
      {filtered.length === 0 ? (
        <p role="status" className="text-sm text-muted-foreground">واژه‌ای یافت نشد.</p>
      ) : (
        <dl className="library-definitions">
          {filtered.map((term) => (
            <div key={glossaryAnchor(term)} id={glossaryAnchor(term)} className="scroll-mt-24">
              <dt className="flex flex-wrap items-start gap-3">
                <a href={`#${glossaryAnchor(term)}`} className="font-semibold text-foreground underline-offset-4 hover:underline">{term.term}</a>
                <Link
                  href={`/course/chapter-${String(term.chapterId).padStart(2, '0')}`}
                  className="rounded border border-border px-1.5 py-0.5 text-xs text-muted-foreground hover:text-foreground"
                >
                  فصل {westernToPersian(term.chapterId)}
                </Link>
              </dt>
              <dd className="mt-1 text-sm leading-6 text-muted-foreground">{term.definition}</dd>
            </div>
          ))}
        </dl>
      )}
      {filtered.length > 0 && <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
        <p role="status" className="text-sm text-muted-foreground">نمایش {westernToPersian(filtered.length)} از {westernToPersian(terms.length)} واژه</p>
      </div>}
    </div>
  );
}
