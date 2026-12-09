import type { GlossaryTerm } from './types';

/** Term-based anchors survive sorting and filtering; the array position is not an identity. */
export function glossaryAnchor(term: GlossaryTerm): string {
  const label = term.term.normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-|-$/g, '');
  return `glossary-${term.chapterId}-${label}`;
}

export function normalizeGlossaryQuery(value: string): string {
  return value.normalize('NFKC').replace(/[يى]/g, 'ی').replace(/ك/g, 'ک').replace(/[\u200c\u200d]/g, ' ').replace(/\s+/g, ' ').trim().toLowerCase();
}

export function filterGlossaryTerms(terms: GlossaryTerm[], search: string, letter: string | null): GlossaryTerm[] {
  const query = normalizeGlossaryQuery(search);
  return terms.filter(term => {
    if (letter && term.term.charAt(0) !== letter) return false;
    return !query || normalizeGlossaryQuery(`${term.term} ${term.definition}`).includes(query);
  }).sort((a, b) => Number(normalizeGlossaryQuery(b.term) === query) - Number(normalizeGlossaryQuery(a.term) === query));
}
