import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import type { Chapter, ContentBlock, Reference, Section } from '../lib/types';
import { buildReadingUnits, decodeAnchor, findReadingUnit, isAnswerTitle, sectionKind } from '../lib/reading-units';
import { extractSourceIds, isSafeSourceUrl, parseLearningText, plainText, prepareContentBlocks, resolveLearningLink, resolveSourceReferences, splitCalloutText } from '../lib/content-presentation';

const read = (path: string) => JSON.parse(readFileSync(path, 'utf8'));
const references: Reference[] = read('content/references.json');
const manifest = read('content/manifest.json');
let sections = 0, anchors = 0, citations = 0;

function textParts(blocks: ContentBlock[]): string[] {
  return blocks.flatMap(block => [block.text, ...(block.items ?? []), ...(block.headers ?? []), ...(block.rows ?? []).flat(), ...textParts(block.content ?? [])].filter((value): value is string => Boolean(value)));
}

for (const meta of manifest.chapters) {
  const chapter: Chapter = read(`content/chapters/${meta.slug}.json`);
  const units = buildReadingUnits(chapter.sections);
  // Pagination must never lose, reorder or duplicate a source section.
  assert.deepEqual(units.flatMap(unit => unit.sections), chapter.sections);
  assert.ok(units.length < chapter.sections.length);
  for (const section of chapter.sections) {
    sections++;
    const index = findReadingUnit(units, section.id);
    assert.ok(index >= 0);
    for (const sub of section.subsections) { anchors++; assert.equal(findReadingUnit(units, sub.id), index); }
    for (const blocks of [section.content, ...section.subsections.map(sub => sub.content)]) {
      const prepared = prepareContentBlocks(blocks);
      // Native lists and figure captions keep every instructional string.
      const before = textParts(blocks).map(text => text.replace(/^[•▪]\s*/, '')).sort();
      const after = [...textParts(prepared.map(item => item.block)), ...prepared.flatMap(item => item.caption ? [item.caption] : [])].sort();
      assert.deepEqual(after, before, `${section.id}: presentation changed instructional text`);
    }
  }
  const sourceIds = extractSourceIds(JSON.stringify(chapter.sections));
  citations += sourceIds.length;
  assert.deepEqual(resolveSourceReferences(sourceIds, references).unresolvedIds, []);
  const project = resolveLearningLink(`P${String(chapter.id).padStart(2, '0')}`)!;
  assert.ok(project);
  const projectSection = chapter.sections.find(section => section.id === project.href.split('#')[1]);
  assert.ok(projectSection && /پروژه/.test(projectSection.title), `Project link must point at actual project: ${project.href}`);
}

for (const path of ['content/book-guide.json', 'content/workbook-guide.json']) {
  const guide: Section[] = read(path);
  assert.deepEqual(resolveSourceReferences(extractSourceIds(JSON.stringify(guide)), references).unresolvedIds, []);
}
for (const worksheet of manifest.worksheets) {
  const link = resolveLearningLink(worksheet.id);
  assert.equal(link?.href, `/workbook/${worksheet.id}`);
}

const tokens = parseLearningText('متن [S001][S002] و [گروه]؛ W14-19 و P01.');
assert.equal(tokens.filter(part => part.type === 'sources').length, 1);
assert.deepEqual(tokens.find(part => part.type === 'sources'), { type: 'sources', ids: ['S001', 'S002'] });
assert.ok(plainText('[گروه] [...] [S001]').includes('[گروه] [...]'));
assert.deepEqual(resolveSourceReferences(['S999'], references), { references: [], unresolvedIds: ['S999'] });
assert.equal(resolveLearningLink('W14-99'), null);
assert.equal(resolveLearningLink('P99'), null);
assert.equal(isSafeSourceUrl('javascript:alert(1)'), false);
assert.equal(isSafeSourceUrl('https://example.org/source'), true);
assert.equal(decodeAnchor('#ch01-s6-2'), 'ch01-s6-2');
assert.equal(decodeAnchor('#%invalid'), '');
assert.equal(sectionKind('۱۹. پروژه عملی: انتخاب منبع مالی'), 'project');
assert.equal(isAnswerTitle('پاسخ‌نامه تشریحی'), true);
assert.equal(splitCalloutText('تعریف کاری فصل کارآفرینی فرایندی است.')?.text, 'کارآفرینی فرایندی است.');
assert.ok(!/\[S\d{3}\]/.test(JSON.stringify(read('public/search-index.json'))), 'Search snippets must not expose source codes');
console.log(`Web presentation passed: ${sections} sections preserved, ${anchors} subsection routes, ${citations} chapter-source mappings, 280 worksheet links, placeholders and unresolved-source handling.`);
