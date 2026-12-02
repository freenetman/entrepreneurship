'use client';

import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import type { GlossaryTerm } from '@/lib/types';

const PERSIAN_ALPHABET = ['آ', 'ا', 'ب', 'پ', 'ت', 'ث', 'ج', 'چ', 'ح', 'خ', 'د', 'ذ', 'ر', 'ز', 'ژ', 'س', 'ش', 'ص', 'ض', 'ط', 'ظ', 'ع', 'غ', 'ف', 'ق', 'ک', 'گ', 'ل', 'م', 'ن', 'و', 'ه', 'ی'];

function westernToPersian(num: number): string {
  return String(num).replace(/[0-9]/g, (d) => '۰۱۲۳۴۵۶۷۸۹'[parseInt(d)]);
}

export function GlossarySection({ terms }: { terms: GlossaryTerm[] }) {
  const searchParams = useSearchParams();
  const requestedTerm = searchParams.get('term') ?? '';
  const root = useRef<HTMLDivElement>(null);
  const [letterFilter, setLetterFilter] = useState<string | null>(null);
  const [search, setSearch] = useState(requestedTerm);
  const [visibleCount, setVisibleCount] = useState(12);

  // Search results identify the term, including when it was outside the first page.
  useEffect(() => {
    setSearch(requestedTerm);
    setLetterFilter(null);
    setVisibleCount(12);
    if (!requestedTerm || window.location.hash !== '#glossary') return;
    const frame = requestAnimationFrame(() => {
      root.current?.scrollIntoView({ block: 'start', behavior: 'instant' });
      root.current?.focus({ preventScroll: true });
    });
    return () => cancelAnimationFrame(frame);
  }, [requestedTerm]);

  // Find which letters have terms
  const availableLetters = new Set(terms.map((t) => t.term.charAt(0)));

  const filtered = terms.filter((t) => {
    if (letterFilter && t.term.charAt(0) !== letterFilter) return false;
    if (search && !t.term.includes(search) && !t.definition.includes(search)) return false;
    return true;
  }).sort((a, b) => Number(b.term === search) - Number(a.term === search));

  return (
    <div ref={root} tabIndex={-1} id="glossary" className="scroll-mt-24">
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
        onChange={(e) => { setSearch(e.target.value); setVisibleCount(12); }}
        aria-label="جستجو در واژه‌نامه"
        placeholder="جستجو در واژه‌نامه..."
        className="mb-4 w-full max-w-sm rounded-lg border border-border bg-card px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
      />

      {/* Alphabet filter */}
      <div className="mb-5 flex flex-wrap gap-1.5" role="group" aria-label="فیلتر حروف الفبا">
        <button
          onClick={() => { setLetterFilter(null); setVisibleCount(12); }}
          aria-pressed={!letterFilter}
          className={`min-h-11 min-w-11 rounded-md px-2.5 py-1 text-sm transition-colors ${!letterFilter ? 'bg-primary text-primary-foreground' : 'bg-secondary text-muted-foreground hover:bg-secondary/80'}`}
        >
          همه
        </button>
        {PERSIAN_ALPHABET.filter((l) => availableLetters.has(l)).map((letter) => (
          <button
            key={letter}
            onClick={() => { setLetterFilter(letter === letterFilter ? null : letter); setVisibleCount(12); }}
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
        <div className="divide-y divide-border rounded-xl border border-border">
          {filtered.slice(0, visibleCount).map((term, i) => (
            <div key={i} className="px-4 py-4">
              <div className="flex flex-wrap items-start gap-3">
                <p className="font-semibold text-foreground">{term.term}</p>
                <Link
                  href={`/course/chapter-${String(term.chapterId).padStart(2, '0')}`}
                  className="rounded border border-border px-1.5 py-0.5 text-xs text-muted-foreground hover:text-foreground"
                >
                  فصل {westernToPersian(term.chapterId)}
                </Link>
              </div>
              {term.definition && (
                <p className="mt-1 text-sm leading-6 text-muted-foreground">{term.definition}</p>
              )}
            </div>
          ))}
        </div>
      )}
      {filtered.length > 0 && <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
        <p role="status" className="text-sm text-muted-foreground">نمایش {westernToPersian(Math.min(visibleCount, filtered.length))} از {westernToPersian(filtered.length)} واژه</p>
        {visibleCount < filtered.length && <button type="button" className="min-h-11 rounded-lg border border-border bg-card px-4 text-sm font-semibold text-primary hover:bg-secondary" onClick={() => setVisibleCount(count => count + 12)}>نمایش واژه‌های بیشتر</button>}
      </div>}
    </div>
  );
}
