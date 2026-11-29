import assert from 'node:assert/strict';
import mammoth from 'mammoth';
import { readFileSync, readdirSync } from 'node:fs';
const read = p => JSON.parse(readFileSync(p, 'utf8'));
const manifest = read('content/manifest.json');
assert.equal(manifest.contentVersion, '2.1');
assert.equal(manifest.chapters.length, 16);
assert.deepEqual([manifest.stats.totalWorksheets, manifest.stats.coreWorksheets, manifest.stats.advancedWorksheets, manifest.stats.optionalWorksheets], [280, 226, 38, 16]);
assert.equal(new Set(manifest.worksheets.map(w => w.id)).size, 280);
assert.equal(readdirSync('content/worksheets').filter(f => f.endsWith('.json')).length, 280);
for (const meta of manifest.chapters) {
  const chapter = read(`content/chapters/${meta.slug}.json`);
  assert.ok(chapter.sections.length > 0);
  assert.equal(chapter.sections[0].title, 'آغاز فصل');
  assert.ok(chapter.sections[0].content.some(b => b.text?.includes('همراه عملی این فصل')));
  assert.ok(chapter.learningObjectives.length > 1, `Real objectives missing: ${meta.slug}`);
  assert.equal(chapter.worksheets.length, meta.worksheetCount);
  assert.deepEqual(chapter.worksheets.map(w => w.id), manifest.worksheets.filter(w => w.chapterId === meta.id).map(w => w.id));
}
for (const meta of manifest.worksheets) {
  const ws = read(`content/worksheets/${meta.id}.json`);
  assert.match(meta.id, /^W-(0[1-9]|1[0-6])-\d{2}$/);
  assert.equal(Number(meta.id.split('-')[1]), ws.chapterId);
  assert.ok(ws.fields.length > 0);
  for (const field of ws.fields) {
    if (['checkbox', 'radio'].includes(field.type)) assert.ok(field.options?.length);
    if (field.type === 'table-rows') assert.ok(field.columns?.length);
  }
}
const glossary = read('content/glossary.json');
assert.equal(glossary.length, 107);
assert.ok(glossary.every(t => t.term && t.definition));
assert.equal(read('content/references.json').length, 72);
const search = read('public/search-index.json');
assert.equal(new Set(search.map(d => d.id)).size, search.length);
assert.equal(search.filter(d => d.type === 'worksheet').length, 280);
assert.equal(search.filter(d => d.type === 'glossary').length, 107);
const bookGuide = JSON.stringify(read('content/book-guide.json'));
const workbookGuide = JSON.stringify(read('content/workbook-guide.json'));
for (const guide of [bookGuide, workbookGuide]) {
  assert.ok(guide.includes('نسخه جامع ۲.۱'), 'Confirmed title-page version must be published');
  assert.ok(!/نسخه جامع\s*(?:۲[.٫]۰|2\.0)/.test(guide), 'Outdated version title must not be published');
}
for (const file of ['book.docx', 'workbook.docx']) {
  const { value } = await mammoth.extractRawText({ path: `public/downloads/${file}` });
  assert.ok(value.includes('نسخه جامع ۲.۱'), `${file} must carry version 2.1`);
  assert.ok(!/نسخه جامع\s*(?:۲[.٫]۰|2\.0)/.test(value), `${file} must not carry version 2.0`);
}
const guide = workbookGuide;
assert.ok(guide.includes('I-09'));
for (let i = 1; i <= 16; i++) assert.ok(guide.includes(`P${String(i).padStart(2, '0')}`));
assert.ok(!JSON.stringify(manifest).includes('W-00-'));
for (const size of [192,512]) assert.equal(readFileSync(`public/icons/icon-${size}.png`).subarray(0,8).toString('hex'), '89504e470d0a1a0a');
assert.deepEqual(readdirSync('public/downloads').sort(), ['book.docx', 'workbook.docx']);
console.log('Content validation passed: 16 chapters, 280 worksheets, 107 glossary terms, 72 references, project/review supplements, valid PNG icons and public download allowlist.');
