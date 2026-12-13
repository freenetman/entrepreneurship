import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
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
const guide = workbookGuide;
assert.ok(guide.includes('I-09'));
for (let i = 1; i <= 16; i++) assert.ok(guide.includes(`P${String(i).padStart(2, '0')}`));
assert.ok(!JSON.stringify(manifest).includes('W-00-'));
for (const size of [192,512]) assert.equal(readFileSync(`public/icons/icon-${size}.png`).subarray(0,8).toString('hex'), '89504e470d0a1a0a');

// Only the two owner-approved release PDFs may be published. Verify the exact bytes.
const approvedDownloads = new Map([
  ['book.pdf', { bytes: 5611063, sha256: '73bf759c8f6be4ef79e054b771bda6916955a2aaaea1f8b75e8b728f9a0c2e7b' }],
  ['workbook.pdf', { bytes: 5074282, sha256: '9040fac33a165c101c3a61a54f813080d886e47f3a781512aa65b5a5c8c05a9c' }],
]);
const downloads = existsSync('public/downloads') ? readdirSync('public/downloads') : [];
assert.deepEqual(downloads.sort(), [...approvedDownloads.keys(), 'hamrah-personal.zip', 'hamrah-advanced.zip', 'hamrah-resources'].sort(), 'Only approved PDFs, generated companion archives and their allowlisted per-file resources may be public downloads.');
for (const [file, expected] of approvedDownloads) {
  const bytes = readFileSync(`public/downloads/${file}`);
  assert.equal(bytes.subarray(0, 5).toString(), '%PDF-', `Invalid PDF: ${file}`);
  assert.equal(bytes.length, expected.bytes, `Unexpected PDF size: ${file}`);
  assert.equal(createHash('sha256').update(bytes).digest('hex'), expected.sha256, `Unapproved PDF bytes: ${file}`);
}
const sourceHashes = new Map([
  ['KOSGEB_Girisimcilik_Ders_Kitabi_2020.pdf', '96cfb9d4508911a94476dcf0dbc931ded06dc31c5ed72f4bac72181ae3b16bb9'],
  ['KOSGEB_Ileri_Girisimcilik_El_Kitabi.pdf', '01c0771f9dcd4544241eee7efc4ab2bf0287a1a62af8b39f8372fc567bb0ada0'],
]);
const sha256 = bytes => createHash('sha256').update(bytes).digest('hex');
for (const [file, hash] of sourceHashes) {
  const path = `source-materials/kosgeb/${file}`;
  // Source PDFs are optional local references and intentionally absent from public Git/CI.
  if (existsSync(path)) assert.equal(sha256(readFileSync(path)), hash, `Source PDF changed: ${file}`);
}
function verifyPublicFiles(directory) {
  for (const entry of readdirSync(directory, { withFileTypes: true })) {
    const path = join(directory, entry.name);
    assert.ok(!entry.isSymbolicLink(), `Public assets must not link to source materials: ${path}`);
    assert.ok(!/kosgeb|source-materials|\.docx$/i.test(path), `Source material exposed under public: ${path}`);
    if (entry.isDirectory()) verifyPublicFiles(path);
    else if (/\.pdf$/i.test(path)) {
      assert.ok(![...sourceHashes.values()].includes(sha256(readFileSync(path))), `Source PDF exposed under public: ${path}`);
    }
  }
}
verifyPublicFiles('public');
console.log('Content validation passed: 16 chapters, 280 worksheets, 107 glossary terms, 72 references, project/review supplements, valid PNG icons, PDF/ZIP downloads and non-public source materials.');
