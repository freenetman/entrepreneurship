// Client-only module — do not import from server components
import Fuse from 'fuse.js';
import type { SearchDocument } from './types';

type SearchResult = { item: SearchDocument; score?: number };

/** Compare Persian/Arabic letter and numeral variants without changing display text. */
export function normalizeSearchText(value: string): string {
  return value.normalize('NFKC').toLowerCase()
    .replace(/[۰-۹]/g, digit => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(digit)))
    .replace(/[٠-٩]/g, digit => String('٠١٢٣٤٥٦٧٨٩'.indexOf(digit)))
    .replace(/[يى]/g, 'ی').replace(/ك/g, 'ک')
    .replace(/[\u064b-\u065f\u0670\u0640]/g, '')
    .replace(/[\u200c\u200d\u200e\u200f]/g, ' ')
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .replace(/\s+/g, ' ').trim();
}

const compact = (value: string) => value.replace(/\s/g, '');

/** A pure engine also used by the regression checks against the published index. */
export function createSearchEngine(documents: SearchDocument[]) {
  const entries = documents.map(item => {
    const title = normalizeSearchText(item.title);
    const body = normalizeSearchText(item.body);
    return { item, title, body, compactTitle: compact(title), compactBody: compact(body) };
  });
  const fuse = new Fuse(entries, {
    keys: [{ name: 'compactTitle', weight: 2 }, { name: 'compactBody', weight: 1 }],
    includeScore: true,
    threshold: 0.4,
    minMatchCharLength: 2,
    ignoreLocation: true,
  });
  return (query: string, typeFilter?: SearchDocument['type']): SearchResult[] => {
    const normalized = normalizeSearchText(query);
    if (!normalized) return [];
    const phrase = compact(normalized);
    const matches = entries.flatMap((entry, order) => {
      if (typeFilter && entry.item.type !== typeFilter) return [];
      // Exact words and phrases must beat unrelated fuzzy matches (for example,
      // اعتبارسنجی must lead to idea validation before اعتبار تجاری).
      const rank = entry.compactTitle === phrase ? 0
        : entry.compactTitle.includes(phrase) ? 1
        : entry.compactBody.includes(phrase) ? 2
        : null;
      return rank === null ? [] : [{ entry, rank, order }];
    });

    const exact = matches.sort((a, b) => a.rank - b.rank || a.order - b.order)
      .map(({ entry, rank }) => ({ item: entry.item, score: rank / 10 }));
    if (exact.length >= 50) return exact.slice(0, 50);
    const exactIds = new Set(exact.map(result => result.item.id));
    // Keep typo tolerance and nearby wording after the exact matches.
    // Filter before limiting, so a populous category cannot hide other types.
    const fuzzy = fuse.search(phrase)
      .filter(result => !exactIds.has(result.item.item.id) && (!typeFilter || result.item.item.type === typeFilter))
      .map(result => ({ item: result.item.item, score: result.score }));
    return [...exact, ...fuzzy].slice(0, 50);
  };
}

let searchIndex: ReturnType<typeof createSearchEngine> | null = null;
let loading: Promise<void> | null = null;

export async function loadSearchIndex(): Promise<void> {
  if (searchIndex) return;
  if (!loading) {
    loading = (async () => {
      const res = await fetch('/search-index.json');
      if (!res.ok) throw new Error('Search index unavailable');
      searchIndex = createSearchEngine(await res.json() as SearchDocument[]);
    })().finally(() => { loading = null; });
  }
  return loading;
}

export function search(query: string, typeFilter?: SearchDocument['type']): SearchResult[] {
  return searchIndex ? searchIndex(query, typeFilter) : [];
}
