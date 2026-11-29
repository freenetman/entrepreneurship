// Client-only module — do not import from server components
import Fuse from 'fuse.js';
import type { SearchDocument } from './types';

let fuse: Fuse<SearchDocument> | null = null;
let loaded = false;

export async function loadSearchIndex(): Promise<void> {
  if (loaded) return;
  const res = await fetch('/search-index.json');
  if (!res.ok) throw new Error('Search index unavailable');
  const docs: SearchDocument[] = await res.json();
  fuse = new Fuse(docs, {
    keys: [
      { name: 'title', weight: 2 },
      { name: 'body', weight: 1 },
    ],
    includeScore: true,
    includeMatches: true,
    threshold: 0.4,
    minMatchCharLength: 2,
    ignoreLocation: true,
  });
  loaded = true;
}

export function search(query: string, typeFilter?: SearchDocument['type']) {
  if (!fuse || !query.trim()) return [];
  const results = fuse.search(query);
  return (typeFilter ? results.filter(r => r.item.type === typeFilter) : results).slice(0, 50);
}
