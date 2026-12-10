import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createSearchEngine, normalizeSearchText } from '../lib/search';
import type { SearchDocument } from '../lib/types';
import { buildSearchDocuments } from './build-search-index';

const documents = JSON.parse(readFileSync('public/search-index.json', 'utf8')) as SearchDocument[];
assert.ok(JSON.stringify(documents) === JSON.stringify(buildSearchDocuments()), 'Rebuild public/search-index.json whenever public content or its presentation changes');
const search = createSearchEngine(documents);
const ids = (query: string, type?: SearchDocument['type']) => search(query, type).map(result => result.item.id);

const validationQueries = ['اعتبارسنجی', 'اعتبار سنجی', 'اعتبار‌سنجی', 'اعتبارسنجي', '  اعتبار   سنجی  '];
for (const query of validationQueries) {
  assert.equal(ids(query)[0], 'chapter-2', 'Idea validation must lead to the relevant chapter, ahead of credit-related fuzzy results');
  assert.deepEqual(ids(query, 'chapter'), ids('اعتبارسنجی', 'chapter'), 'Spacing, ZWNJ and Persian/Arabic variants must preserve chapter results');
  assert.notEqual(ids(query, 'chapter')[0], 'chapter-11', 'An unrelated fuzzy chapter must not replace exact validation matches');
}

for (const query of ['جریان نقدی', 'جريان نقدي', 'جریان‌نقدی', 'جریاننقدی']) {
  assert.equal(ids(query, 'chapter')[0], 'chapter-10');
  assert.ok(ids(query, 'chapter').includes('chapter-3'), 'Cash flow must also be discoverable within feasibility topics');
}

assert.equal(ids('پنج فرض پنهان ایده', 'worksheet')[0], 'worksheet-W-02-01', 'Search worksheet prompts, not just titles and categories');
assert.equal(ids('پنج فرض پنهان ايده', 'worksheet')[0], 'worksheet-W-02-01');
assert.equal(ids('آیا فقط افراد در دسترس', 'worksheet')[0], 'worksheet-W-02-05', 'Search public table prompts in later fields too');
assert.equal(ids('اعتبارسنحی', 'chapter')[0], 'chapter-2', 'A typo must still use fuzzy fallback when no exact result exists');
assert.ok(ids('خلق ارزش', 'glossary').length, 'Glossary discovery remains available');
assert.deepEqual(ids('  '), []);
assert.deepEqual(ids('؟!'), []);
assert.equal(normalizeSearchText('كسب‌وكار ۱۲٣'), normalizeSearchText('کسب وکار 123'));

// The first 50 results of a busy category must not hide a matching chapter.
const populous: SearchDocument[] = Array.from({ length: 60 }, (_, index) => ({
  id: `worksheet-${index}`, type: 'worksheet', title: 'کارآفرینی', body: 'تمرین', url: `/workbook/test-${index}`,
}));
populous.push({ id: 'target-chapter', type: 'chapter', title: 'کارآفرینی', body: 'درس', url: '/course/test' });
const filteredSearch = createSearchEngine(populous);
assert.equal(filteredSearch('کارآفرینی').length, 50);
assert.equal(filteredSearch('کارآفرینی', 'chapter')[0]?.item.id, 'target-chapter');
assert.equal(filteredSearch('کارافرینی', 'chapter')[0]?.item.id, 'target-chapter', 'Filter fuzzy results before the limit too');

assert.doesNotMatch(JSON.stringify(documents.map(({ title, body }) => ({ title, body }))), /\[S\d{3}\]|\b[WP]-?\d{2}(?:-\d{2})?\b/, 'Keep internal source codes out of readable search text');
assert.equal(documents.filter(document => document.type === 'worksheet').length, 280);
assert.equal(documents.filter(document => document.type === 'chapter').length, 16);
console.log(`Search relevance passed: ${documents.length} current records, validation and cash-flow queries, Persian variants, worksheet prompts, typo fallback and category limits.`);
