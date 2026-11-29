'use client';

import Link from 'next/link';
import { useState } from 'react';
import type { GlossaryTerm } from '@/lib/types';

const PERSIAN_ALPHABET = ['آ', 'ا', 'ب', 'پ', 'ت', 'ث', 'ج', 'چ', 'ح', 'خ', 'د', 'ذ', 'ر', 'ز', 'ژ', 'س', 'ش', 'ص', 'ض', 'ط', 'ظ', 'ع', 'غ', 'ف', 'ق', 'ک', 'گ', 'ل', 'م', 'ن', 'و', 'ه', 'ی'];

function westernToPersian(num: number): string {
  return String(num).replace(/[0-9]/g, (d) => '۰۱۲۳۴۵۶۷۸۹'[parseInt(d)]);
}

export function GlossarySection({ terms }: { terms: GlossaryTerm[] }) {
  const [letterFilter, setLetterFilter] = useState<string | null>(null);
  const [search, setSearch] = useState('');

  // Find which letters have terms
  const availableLetters = new Set(terms.map((t) => t.term.charAt(0)));

  const filtered = terms.filter((t) => {
    if (letterFilter && t.term.charAt(0) !== letterFilter) return false;
    if (search && !t.term.includes(search) && !t.definition.includes(search)) return false;
    return true;
  });

  return (
    <div id="glossary" className="scroll-mt-24">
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
        placeholder="جستجو در واژه‌نامه..."
        className="mb-4 w-full max-w-sm rounded-lg border border-border bg-card px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
      />

      {/* Alphabet filter */}
      <div className="mb-5 flex flex-wrap gap-1.5" role="group" aria-label="فیلتر حروف الفبا">
        <button
          onClick={() => setLetterFilter(null)}
          className={`rounded-md px-2.5 py-1 text-sm transition-colors ${!letterFilter ? 'bg-primary text-primary-foreground' : 'bg-secondary text-muted-foreground hover:bg-secondary/80'}`}
        >
          همه
        </button>
        {PERSIAN_ALPHABET.filter((l) => availableLetters.has(l)).map((letter) => (
          <button
            key={letter}
            onClick={() => setLetterFilter(letter === letterFilter ? null : letter)}
            className={`rounded-md px-2.5 py-1 text-sm transition-colors ${letter === letterFilter ? 'bg-primary text-primary-foreground' : 'bg-secondary text-muted-foreground hover:bg-secondary/80'}`}
          >
            {letter}
          </button>
        ))}
      </div>

      {/* Terms list */}
      {filtered.length === 0 ? (
        <p className="text-sm text-muted-foreground">واژه‌ای یافت نشد.</p>
      ) : (
        <div className="divide-y divide-border rounded-xl border border-border">
          {filtered.map((term, i) => (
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
    </div>
  );
}
