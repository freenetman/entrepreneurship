'use client';

import Link from 'next/link';
import { Suspense, useCallback, useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import type { GlossaryTerm } from '@/lib/types';
import { filterGlossaryTerms, glossaryAnchor } from '@/lib/glossary-presentation';

const PERSIAN_ALPHABET = ['آ', 'ا', 'ب', 'پ', 'ت', 'ث', 'ج', 'چ', 'ح', 'خ', 'د', 'ذ', 'ر', 'ز', 'ژ', 'س', 'ش', 'ص', 'ض', 'ط', 'ظ', 'ع', 'غ', 'ف', 'ق', 'ک', 'گ', 'ل', 'م', 'ن', 'و', 'ه', 'ی'];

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
  const [letterFilter, setLetterFilter] = useState<string | null>(null);
  const [search, setSearch] = useState('');

  // Existing search links continue to focus a requested term after hydration.
  const requestTerm = useCallback((requestedTerm: string) => {
    setSearch(requestedTerm);
    setLetterFilter(null);
    if (!requestedTerm || window.location.hash !== '#glossary') return;
    const frame = requestAnimationFrame(() => {
      root.current?.scrollIntoView({ block: 'start', behavior: 'instant' });
      root.current?.focus({ preventScroll: true });
    });
    return () => cancelAnimationFrame(frame);
  }, []);

  // Find which letters have terms
  const availableLetters = new Set(terms.map((t) => t.term.charAt(0)));

  const filtered = filterGlossaryTerms(terms, search, letterFilter);

  return (
    <div ref={root} tabIndex={-1} id="glossary" className="scroll-mt-24">
      <Suspense fallback={null}><GlossaryQuerySync onRequest={requestTerm} /></Suspense>
      <div className="mb-5 flex flex-wrap items-center gap-3">
        <h2 className="text-xl font-bold text-foreground">واژه‌نامه</h2>
        <span className="rounded-full bg-secondary px-2.5 py-0.5 text-xs text-muted-foreground">
          {westernToPersian(terms.length)} واژه
        </span>
      </div>

      {/* Search input */}
      <input
        type="search"
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        aria-label="جستجو در واژه‌نامه"
        placeholder="جستجو در واژه‌نامه..."
        className="mb-4 w-full max-w-sm rounded-lg border border-border bg-card px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
      />

      {/* Alphabet filter */}
      <div className="mb-5 flex flex-wrap gap-1.5" role="group" aria-label="فیلتر حروف الفبا">
        <button
          type="button"
          onClick={() => setLetterFilter(null)}
          aria-pressed={!letterFilter}
          className={`min-h-11 min-w-11 rounded-md px-2.5 py-1 text-sm transition-colors ${!letterFilter ? 'bg-primary text-primary-foreground' : 'bg-secondary text-muted-foreground hover:bg-secondary/80'}`}
        >
          همه
        </button>
        {PERSIAN_ALPHABET.filter((l) => availableLetters.has(l)).map((letter) => (
          <button
            key={letter}
            type="button"
            onClick={() => setLetterFilter(letter === letterFilter ? null : letter)}
            aria-pressed={letter === letterFilter}
            className={`min-h-11 min-w-11 rounded-md px-2.5 py-1 text-sm transition-colors ${letter === letterFilter ? 'bg-primary text-primary-foreground' : 'bg-secondary text-muted-foreground hover:bg-secondary/80'}`}
          >
            {letter}
          </button>
        ))}
      </div>

      {/* Terms list */}
      {filtered.length === 0 ? (
        <p role="status" className="text-sm text-muted-foreground">واژه‌ای یافت نشد.</p>
      ) : (
        <dl className="divide-y divide-border rounded-xl border border-border">
          {filtered.map((term) => (
            <div key={glossaryAnchor(term)} id={glossaryAnchor(term)} className="scroll-mt-24 px-4 py-4">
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
