import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import type { Chapter, ContentBlock, GlossaryTerm, Reference, Section } from '../lib/types';
import { buildReadingUnits, chapterOutcome, decodeAnchor, findReadingUnit, isAnswerTitle, sectionKind, toPersianNumber } from '../lib/reading-units';
import { extractSourceIds, isSafeSourceUrl, parseLearningText, plainText, prepareContentBlocks, publicSourceNote, referenceCitationText, resolveLearningLink, resolveSourceReferences, splitCalloutText } from '../lib/content-presentation';
import { matchesWorksheetQuery, normalizeWorkbookQuery, worksheetLabel } from '../lib/workbook-presentation';
import { filterGlossaryTerms, glossaryAnchor } from '../lib/glossary-presentation';
import { prepareSourceGuide, sourceGuideTitle } from '../lib/source-guide-presentation';

const read = (path: string) => JSON.parse(readFileSync(path, 'utf8'));
const references: Reference[] = read('content/references.json');
const manifest = read('content/manifest.json');
let sections = 0, anchors = 0, citations = 0;
const outcomes: string[] = [];

function textParts(blocks: ContentBlock[]): string[] {
  return blocks.flatMap(block => [block.text, ...(block.items ?? []), ...(block.headers ?? []), ...(block.rows ?? []).flat(), ...textParts(block.content ?? [])].filter((value): value is string => Boolean(value)));
}

for (const meta of manifest.chapters) {
  const chapter: Chapter = read(`content/chapters/${meta.slug}.json`);
  const units = buildReadingUnits(chapter.sections);
  assert.equal(chapter.estimatedReadMinutes, meta.estimatedReadMinutes, `${meta.slug}: the lesson and course index must share one full-text reading estimate`);
  const outcome = chapterOutcome(chapter.sections);
  assert.ok(outcome.length > 0 && JSON.stringify(chapter.sections).includes(outcome), `${meta.slug}: show the chapter's actual deliverable`);
  outcomes.push(outcome);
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
assert.equal(new Set(outcomes).size, 16, 'Every chapter must show its own deliverable instead of a generic repeated outcome');

for (const reference of references) {
  assert.doesNotMatch(referenceCitationText(reference, references), /\bS\d{3}\b|یادداشت ممیزی/, 'Public source notes must use readable source names and labels');
}
const scopeNote = 'یادداشت دامنه: یادداشت ممیزی: راهنما مختص ایالات متحده است؛ الزام حقوقی عمومی نیست.';
assert.equal(publicSourceNote(scopeNote, references), 'دامنه‌ی استفاده: راهنما مختص ایالات متحده است؛ الزام حقوقی عمومی نیست.', 'Cleaning editorial labels must retain the substantive source caveat');
assert.equal(sourceGuideTitle('[S009] The Path of Warriors and Winners'), 'The Path of Warriors and Winners', 'Source headings must not duplicate names when their citation markers are removed');

function guideImages(value: unknown): string[] {
  if (Array.isArray(value)) return value.flatMap(guideImages);
  if (!value || typeof value !== 'object') return [];
  const record = value as Record<string, unknown>;
  return [
    ...(record.type === 'image' && typeof record.src === 'string' ? [record.src] : []),
    ...Object.values(record).flatMap(guideImages),
  ];
}

function guideVisibleText(value: unknown): string[] {
  if (typeof value === 'string') return [plainText(value)];
  if (Array.isArray(value)) return value.flatMap(guideVisibleText);
  if (!value || typeof value !== 'object') return [];
  return Object.entries(value).filter(([key]) => !['id', 'src'].includes(key)).flatMap(([, item]) => guideVisibleText(item));
}

let guideImageCount = 0, guideProjectCount = 0;
for (const path of ['content/book-guide.json', 'content/workbook-guide.json']) {
  const guide: Section[] = read(path);
  assert.deepEqual(resolveSourceReferences(extractSourceIds(JSON.stringify(guide)), references).unresolvedIds, []);
  const sourceSnapshot = JSON.stringify(guide);
  const presented = prepareSourceGuide(guide);
  assert.equal(JSON.stringify(guide), sourceSnapshot, `${path}: web adaptation must not mutate source content`);
  assert.deepEqual(guideImages(presented), guideImages(guide), `${path}: retain every instructional diagram in order`);
  guideImageCount += guideImages(presented).length;

  const projects = guide.filter(section => /^P\d{2}\b/.test(section.title));
  assert.ok(projects.every(project => presented.some(section => section.id === project.id)), `${path}: preserve every chapter project`);
  guideProjectCount += projects.length;
  assert.ok(presented.every(section => !['فهرست فصل‌ها و بخش‌ها', 'واژه‌نامه مشترک دوره'].includes(section.title)), `${path}: use live navigation and the canonical glossary`);
  assert.ok(!presented.flatMap(section => [section, ...section.subsections]).flatMap(section => section.content).some(block =>
    block.type === 'table' && !block.headers?.length && (block.rows?.length ?? 0) >= 16
    && block.rows!.every(row => row.length === 2 && /^[۰-۹0-9]+$/.test(row[1]))
  ), `${path}: no stale printed page-number table of contents`);
  const visibleGuide = guideVisibleText(presented).join('\n');
  assert.ok(!/هسته دانشی|ویرایش متن در Word|به‌روزرسانی فیلد|شناسه‌های W|CASE-01|\b[DIK]-?\d{2}|\bS\d{3}\b|یادداشت ممیزی|تمام ۲۸۰ برگه حفظ شده‌اند|قابل حذف از مجموعه/.test(visibleGuide), `${path}: keep internal and print-production instructions out of public guides`);
}
assert.equal(guideImageCount, 11, 'Both guides retain their 11 diagram occurrences');
assert.equal(guideProjectCount, 16, 'Every chapter retains its project');

const glossary: GlossaryTerm[] = read('content/glossary.json');
const bookGuide: Section[] = read('content/book-guide.json');
const legacyGlossaryRows = bookGuide.find(section => section.title === 'واژه‌نامه مشترک دوره')!.content.find(block => block.type === 'table')!.rows!;
assert.equal(glossary.length, 107);
assert.equal(legacyGlossaryRows.length, glossary.length);
assert.ok(legacyGlossaryRows.every(([term, definition]) => glossary.some(entry => entry.term === term && entry.definition === definition)), 'Removing the duplicate print glossary must retain every original term and complete definition');
assert.equal(new Set(glossary.map(glossaryAnchor)).size, glossary.length, 'Every glossary entry has a unique anchor');
assert.deepEqual([...glossary].reverse().map(glossaryAnchor).reverse(), glossary.map(glossaryAnchor), 'Glossary identities cannot depend on list order');
assert.deepEqual(filterGlossaryTerms(glossary, '', null), glossary, 'All definitions are available before filtering, without a pagination gate');
for (const [first, second] of [['ارزش پيشنهادي', 'ارزش پیشنهادی'], ['decision AUTHORITY', 'Decision authority'], ['امکان‌پذیری', 'امکان پذیری']]) {
  const matches = filterGlossaryTerms(glossary, first, null);
  assert.ok(matches.length > 0);
  assert.deepEqual(matches, filterGlossaryTerms(glossary, second, null), 'Equivalent Persian/Arabic characters, word spacing and English case preserve search results');
}
const letter = glossary[0].term.charAt(0);
assert.deepEqual(filterGlossaryTerms(glossary, '', letter), glossary.filter(term => term.term.startsWith(letter)), 'Alphabet filtering must not silently paginate matching definitions');
for (const worksheet of manifest.worksheets) {
  const link = resolveLearningLink(worksheet.id);
  assert.equal(link?.href, `/workbook/${worksheet.id}`);
  const source = read(`content/worksheets/${worksheet.id}.json`);
  assert.equal(worksheetLabel(worksheet.id), `تمرین ${toPersianNumber(source.sequenceInChapter)}`, 'Visible numbering must match the original worksheet sequence');
  const query = `تمرین ${toPersianNumber(source.sequenceInChapter)} فصل ${toPersianNumber(source.chapterId)}`;
  assert.deepEqual(manifest.worksheets.filter((item: typeof worksheet) => matchesWorksheetQuery(item, query)).map((item: typeof worksheet) => item.id), [worksheet.id], 'A specific exercise and chapter query must preserve canonical identity');
}

const exerciseTen = manifest.worksheets.filter((worksheet: { id: string }) => read(`content/worksheets/${worksheet.id}.json`).sequenceInChapter === 10).map((worksheet: { id: string }) => worksheet.id);
for (const query of ['تمرین 10', 'تمرین ۱۰', 'تمرین ١٠', '10', '۱۰', '١٠']) {
  assert.deepEqual(manifest.worksheets.filter((worksheet: typeof manifest.worksheets[number]) => matchesWorksheetQuery(worksheet, query)).map((worksheet: { id: string }) => worksheet.id), exerciseTen, 'Persian, Arabic and ASCII exercise numbers must find the same exact sequence');
}
assert.equal(normalizeWorkbookQuery('  تمرين ١٠  '), 'تمرین 10');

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
console.log(`Web presentation passed: ${sections} sections preserved, ${anchors} subsection routes, ${citations} chapter-source mappings, 280 stable worksheet links/labels and exact numeric searches, 107 complete glossary definitions/anchors, ${guideImageCount} guide diagrams and ${guideProjectCount} projects, source immutability, public-guide cleanup, placeholders and unresolved-source handling.`);
