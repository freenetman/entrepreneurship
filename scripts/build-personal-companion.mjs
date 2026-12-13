#!/usr/bin/env node
/** Build portable ZIP from published course JSON. No private sources or user answers. */
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync, mkdirSync, rmSync } from 'node:fs';
import { buildFinancialWorkbook } from './build-financial-workbook.mjs';
import { join, dirname } from 'node:path';
import { deflateRawSync } from 'node:zlib';

const root = process.cwd();
const content = path => readFileSync(join(root, path), 'utf8');
const read = path => JSON.parse(content(path));
const manifest = read('content/manifest.json');
const offer = read('companion/advanced/offer.json');
assert.equal(offer.chapters, manifest.chapters.length);
assert.equal(offer.exercises, manifest.worksheets.length);
assert.equal(manifest.chapters.length, 16, 'Expected 16 published chapters');
assert.equal(manifest.worksheets.length, 280, 'Expected 280 published worksheets');
const files = new Map();
const worksheetSectionMap = read('companion/worksheet-section-map.json');
const chapterSectionTitles = new Map();
assert.deepEqual(Object.keys(worksheetSectionMap).sort(), manifest.worksheets.map(w => w.id).sort(), 'Companion worksheet lesson map must cover exactly all worksheets');

function add(name, value) {
  assert(!files.has(name), 'Duplicate companion entry: ' + name);
  files.set(name, value.endsWith('\n') ? value : value + '\n');
}
function clean(value = '') {
  return String(value).replace(/\r/g, '').replace(/\u0000/g, '').trim();
}
function cell(value) {
  return clean(value).replace(/\|/g, '\\|').replace(/\n/g, ' ');
}
function blocks(items = []) {
  const result = [];
  for (const block of items) {
    if (block.label) result.push('**' + clean(block.label) + '**');
    if (block.text) result.push(clean(block.text));
    if (block.items?.length) result.push(block.items.map((item, i) => (block.type === 'ordered-list' ? (i + 1) + '. ' : '- ') + clean(item)).join('\n'));
    if (block.headers?.length || block.rows?.length) {
      const headers = block.headers?.length ? block.headers : (block.rows?.[0] ?? []).map((_, i) => 'ستون ' + (i + 1));
      result.push('| ' + headers.map(cell).join(' | ') + ' |\n|' + headers.map(() => '---').join('|') + '|\n' +
        (block.rows ?? []).map(row => '| ' + headers.map((_, i) => cell(row[i])).join(' | ') + ' |').join('\n'));
    }
    if (block.type === 'image' && block.alt) result.push('[توضیح تصویر: ' + clean(block.alt) + ']');
    if (block.content?.length) result.push(blocks(block.content));
  }
  return result.filter(Boolean).join('\n\n');
}
function section(section) {
  return [
    '## ' + clean(section.title) + ' (' + section.id + ')',
    blocks(section.content),
    ...(section.subsections ?? []).flatMap(sub => ['### ' + clean(sub.title) + ' (' + sub.id + ')', blocks(sub.content)]),
  ].filter(Boolean).join('\n\n');
}
function formatField(field) {
  const parts = ['- **' + clean(field.label || field.id) + '**' + (field.hint ? ' — ' + clean(field.hint) : '')];
  if (field.placeholder) parts.push('  - راهنما: ' + clean(field.placeholder));
  if (field.evidencePrompt) parts.push('  - شاهد مورد نیاز: ' + clean(field.evidencePrompt));
  if (field.options?.length) parts.push('  - گزینه‌ها: ' + field.options.map(option => clean(option.label)).join(' | '));
  if (field.columns?.length) parts.push('  - ستون‌ها: ' + field.columns.map(col => clean(col.label)).join(' | '));
  if (field.initialRows?.length) {
    const promptColumns = (field.columns ?? []).filter(col => /پرسش|موضوع|معیار|گزینه|شرح|بخش|فعالیت|شاخص|مولفه|مؤلفه|وضعیت/.test(col.label));
    parts.push(...field.initialRows.map(row => '  - ' + (promptColumns.length ? promptColumns : (field.columns ?? []).slice(0, 1))
      .map(col => clean(row[col.key] ?? '')).filter(Boolean).join(' | ')).filter(x => x.trim() !== '-'));
  }
  if (field.decisionFields) parts.push('  - فیلدهای تصمیم: ' + Object.values(field.decisionFields).map(clean).join(' | '));
  return parts.join('\n');
}
function worksheetInstruction(instruction) {
  return ['## ' + clean(instruction.title), blocks(instruction.content),
    ...(instruction.subsections ?? []).flatMap(sub => ['### ' + clean(sub.title), blocks(sub.content)])].filter(Boolean).join('\n\n');
}
function worksheetText(ws, lessonIds) {
  return [
    '# ' + ws.title + ' (' + ws.id + ')',
    'فصل ' + ws.chapterId + ' | دسته: ' + ({core:'هسته',advanced:'تکمیلی',optional:'اختیاری'}[ws.category] ?? ws.category),
    'نشانی آنلاین: https://iran-karafarin.com/workbook/' + ws.id,
    ws.description, ws.objective,
    'درس‌های مرتبط (نگاشت مشاوره‌ای پیشنهادی): ' + lessonIds.map(id => id + ' — ' + chapterSectionTitles.get(ws.chapterId).get(id)).join(' | '),
    ...(ws.instructions ?? []).map(worksheetInstruction),
    '## پرسش‌ها و قالب‌های تمرین',
    ...ws.fields.map(formatField),
    ...(ws.repeatableGroups ?? []).flatMap(group => ['### ' + group.label, ...group.fields.map(formatField)]),
    ws.relatedWorksheetIds?.length ? 'تمرین‌های مرتبط: ' + ws.relatedWorksheetIds.join('، ') : '',
  ].filter(Boolean).join('\n\n');
}
const catalog = [
  '# نقشه‌ی محتوای عمومی همراه', '',
  'دوره‌ی «دانشی برای ساختن» | نسخه‌ی محتوای ' + manifest.contentVersion,
  'نشانی اصلی: https://iran-karafarin.com',
  'این فهرست فقط محتوای منتشرشده است، نه پرونده‌ی شخصی یا هسته‌ی دانش داخلی.', '',
  '## فصل‌ها',
];
for (const meta of manifest.chapters) {
  const ch = read('content/chapters/' + meta.slug + '.json');
  const filename = 'references/chapters/' + meta.slug + '.md';
  chapterSectionTitles.set(ch.id, new Map(ch.sections.flatMap(s => [[s.id, clean(s.title)], ...(s.subsections ?? []).map(sub => [sub.id, clean(sub.title)])])));
  const lines = [
    '# ' + ch.title, 'فصل ' + ch.id + ' | نسخه‌ی محتوای ' + manifest.contentVersion,
    'نشانی آنلاین: https://iran-karafarin.com/course/' + ch.slug, ch.description, '## اهداف یادگیری',
    ...(ch.learningObjectives ?? []).map(x => '- ' + clean(x.text)),
    ...ch.sections.map(section),
  ];
  if (ch.project) lines.push('## پروژه‌ی فصل: ' + ch.project.title, ch.project.description,
    ...(ch.project.deliverables ?? []).map(x => '- ' + clean(x)));
  add(filename, lines.filter(Boolean).join('\n\n'));
  catalog.push('- [فصل ' + ch.id + ': ' + clean(ch.title) + '](chapters/' + meta.slug + '.md) — [مطالعه در سایت](https://iran-karafarin.com/course/' + meta.slug + ')');
}
catalog.push('', '## برگه‌های تمرین', '');
const worksheetBuckets = new Map(manifest.chapters.map(ch => [ch.id, []]));
for (const meta of manifest.worksheets) {
  const ws = read('content/worksheets/' + meta.id + '.json');
  assert.equal(ws.id, meta.id, 'Worksheet identifier mismatch');
  assert.equal(ws.chapterId, meta.chapterId, 'Worksheet chapter mismatch');
  const lessonIds = worksheetSectionMap[ws.id];
  assert(Array.isArray(lessonIds) && lessonIds.length && new Set(lessonIds).size === lessonIds.length, 'Missing or duplicate lesson mapping: ' + ws.id);
  for (const id of lessonIds) assert(chapterSectionTitles.get(ws.chapterId)?.has(id), 'Unknown lesson ' + id + ' for ' + ws.id);
  worksheetBuckets.get(meta.chapterId).push(worksheetText(ws, lessonIds));
  catalog.push('- [' + meta.id + ' — ' + clean(meta.title) + '](worksheets/chapter-' + String(meta.chapterId).padStart(2, '0') + '.md) — [تمرین در سایت](https://iran-karafarin.com/workbook/' + meta.id + ') — درس‌های مرتبط (پیشنهادی): ' + lessonIds.join('، '));
}
for (const [chapterId, items] of worksheetBuckets) {
  add('references/worksheets/chapter-' + String(chapterId).padStart(2, '0') + '.md',
    '# تمرین‌های فصل ' + chapterId + '\n\n' + items.join('\n\n---\n\n'));
}
add('references/catalog.md', catalog.join('\n'));
const glossary = read('content/glossary.json');
add('references/glossary.md', '# واژه‌نامه‌ی دوره\n\n' + glossary.map(g => '## ' + clean(g.term) + '\n\n' + clean(g.definition)).join('\n\n'));
const references = read('content/references.json');
add('references/references.md', '# منابع منتشرشده‌ی دوره\n\n' + references.map(r => '- ' + clean(r.title) + (r.author ? ' — ' + clean(r.author) : '') + (r.url ? '\n  ' + r.url : '')).join('\n'));
for (const name of ['SKILL.md', 'README.md', 'templates/business-profile.md', 'templates/session-log.md',
  'references/knowledge-map.md', 'references/consulting-playbooks.md', 'references/examples.md'])
  add(name, content('companion/' + name));
add('LICENSE-CONTENT.md', content('CONTENT-LICENSE.md').replace('(README.md#مجوزها)', '(https://github.com/freenetman/entrepreneurship#مجوزها)').replace('(THIRD-PARTY-NOTICES.md)', '(https://github.com/freenetman/entrepreneurship/blob/main/THIRD-PARTY-NOTICES.md)'));
for (const name of ['references/knowledge-map.md','references/consulting-playbooks.md','references/examples.md']) {
  for (const id of files.get(name).match(/\b(?:ch\d{2}-s\d+(?:-\d+)?|W-\d{2}-\d{2})\b/g) ?? []) {
    if (id.startsWith('W-')) assert(Object.hasOwn(worksheetSectionMap, id), 'Unknown worksheet ' + id + ' in ' + name);
    else assert(chapterSectionTitles.get(Number(id.slice(2,4)))?.has(id), 'Unknown lesson ' + id + ' in ' + name);
  }
}

const fixedDate = new Date('2026-01-01T00:00:00Z');
function crc32(buf) {
  let crc = ~0;
  for (const byte of buf) {
    crc ^= byte;
    for (let i = 0; i < 8; i++) crc = (crc >>> 1) ^ ((crc & 1) ? 0xedb88320 : 0);
  }
  return (~crc) >>> 0;
}
function u16(n) { const b=Buffer.alloc(2); b.writeUInt16LE(n); return b; }
function u32(n) { const b=Buffer.alloc(4); b.writeUInt32LE(n >>> 0); return b; }
const time = (fixedDate.getUTCHours() << 11) | (fixedDate.getUTCMinutes() << 5) | (fixedDate.getUTCSeconds() >> 1);
const date = ((fixedDate.getUTCFullYear() - 1980) << 9) | ((fixedDate.getUTCMonth() + 1) << 5) | fixedDate.getUTCDate();
function zipBytes(profileFiles, rootDir = '') {
const local = [], central = [];
let offset = 0;
for (const [path, text] of [...profileFiles.entries()].sort(([a],[b]) => a.localeCompare(b, 'en'))) {
  const name = Buffer.from(rootDir + path, 'utf8');
  const data = Buffer.isBuffer(text) ? text : Buffer.from(text, 'utf8');
  const zipped = deflateRawSync(data, { level: 9 });
  const crc = crc32(data);
  const localHeader = Buffer.concat([u32(0x04034b50),u16(20),u16(0x0800),u16(8),u16(time),u16(date),
    u32(crc),u32(zipped.length),u32(data.length),u16(name.length),u16(0)]);
  local.push(localHeader,name,zipped);
  central.push(Buffer.concat([u32(0x02014b50),u16(20),u16(20),u16(0x0800),u16(8),u16(time),u16(date),
    u32(crc),u32(zipped.length),u32(data.length),u16(name.length),u16(0),u16(0),u16(0),u16(0),u32(0),u32(offset),name]));
  offset += localHeader.length + name.length + zipped.length;
}
assert(profileFiles.size < 65535, 'Too many ZIP entries');
const centralBytes = Buffer.concat(central);
const end = Buffer.concat([u32(0x06054b50),u16(0),u16(0),u16(profileFiles.size),u16(profileFiles.size),u32(centralBytes.length),u32(offset),u16(0)]);
return Buffer.concat([...local,centralBytes,end]);
}
function writeArchive(profileFiles, rootDir, filename) {
const output = zipBytes(profileFiles, rootDir);
mkdirSync(join(root,'public/downloads'), { recursive: true });
writeFileSync(join(root,'public/downloads',filename),output);
console.log('PASS ' + filename + ': ' + profileFiles.size + ' entries, ' + output.length + ' bytes, content ' + manifest.contentVersion);
}

writeArchive(files, 'hamrah-karafarini/', 'hamrah-personal.zip');
const advanced = new Map(files);
const advancedSkill = files.get('SKILL.md').replace(/^name: hamrah-karafarini$/m, 'name: hamrah-karafarini-advanced')
  .replace(/^description: .*$/m, 'description: همراه پیشرفته فارسی کارآفرینی؛ از دانش دوره و گردش‌کار پژوهش بازار، تحلیل مالی و داده و تصمیم‌سازی برای ساخت خروجی اجرایی استفاده کن.');
advanced.set('SKILL.md', advancedSkill + '\n' + content('companion/advanced/profile.md'));
advanced.set('README.md', content('companion/advanced/README.md') + '\n' + files.get('README.md').replace(/^# همراه شخصی کارآفرینی \| راهنمای شروع$/m, '## راهنمای مشترک استفاده از همراه').replace('همه‌ی ۴۳ فایل', 'همه‌ی فایل‌ها'));
for (const name of ['references/advanced-workflows.md', 'templates/evidence-register.csv',
  'templates/financial-scenarios.csv', 'templates/experiment-tracker.csv', 'templates/decision-brief.md',
  "references/venture-workflows.md",
  "references/calculator-guide.md",
  "scripts/feasibility.py",
  "templates/feasibility-brief.md",
  "templates/cash-flow.csv",
  "templates/customer-interviews.csv",
  "templates/operating-dashboard.csv",
  "templates/risk-register.csv",
  "templates/execution-plan.csv",
  "templates/venture-state.json",
  "templates/investor-brief.md",
  "templates/legal-readiness.md",
  "templates/sop.md",
  "references/financial-lab.md",
  "references/market-research-protocol.md",
  "references/sector-playbooks.md",
  "references/document-studio.md",
  "references/advisory-board.md",
  "references/workspace-runbook.md",
  "references/worked-case.md",
  "templates/competitor-matrix.csv",
  "templates/market-brief.md",
  "templates/business-plan.md",
  "templates/commercial-proposal.md",
  "templates/sales-plan.md",
  "templates/role-scorecard.md",
  "templates/management-review.md",
  "templates/session-handoff.md"]) {
  assert(!advanced.has(name), 'Duplicate advanced entry: ' + name);
  const value = content('companion/advanced/' + name);
  advanced.set(name, value.endsWith('\n') ? value : value + '\n');
}
assert.equal(files.size, 43);
advanced.set('templates/financial-model.xlsx', buildFinancialWorkbook(zipBytes));
assert.equal(advanced.size, offer.fileCount, 'Update the public offer when the Advanced package changes');
const advancedOnly = [...advanced.keys()].filter(name => !files.has(name)).sort();
const advertisedResources = offer.features.flatMap(feature => feature.resources).sort();
assert.deepEqual(advertisedResources, advancedOnly, 'Review the offer feature list whenever Advanced tools are added or removed');
assert.ok(offer.features.every(feature => feature.title.trim() && feature.description.trim() && feature.resources.length));
assert.ok(offer.introductionHint.trim(), 'Keep the invitation to introduce yourself in the email');
writeArchive(advanced, 'hamrah-karafarini-advanced/', 'hamrah-advanced.zip');

// Only publish the allowlisted archive entries, never the source directory.
// This fixed generated path is excluded from automatic offline preparation.
const resources = join(root, 'public/downloads/hamrah-resources');
rmSync(resources, { recursive: true, force: true });
for (const [mode, entries] of [['personal', files], ['advanced', advanced]]) {
  const target = join(resources, mode);
  mkdirSync(target, { recursive: true });
  const index = ['# فهرست فایل‌های عمومی همراه ' + (mode === 'advanced' ? 'پیشرفته' : 'شخصی'), '', 'نسخه محتوای دوره ' + manifest.contentVersion + ' | کارگاه همراه نسخه ۲', 'فقط فایل مرتبط را باز کنید. لینک به‌تنهایی به معنای دسترسی یا خواندن نیست.', '', 'نشانی رسمی: https://iran-karafarin.com/downloads/hamrah-resources/' + mode + '/', '', ...[...entries.keys()].sort().map(name => '- [' + name + '](https://iran-karafarin.com/downloads/hamrah-resources/' + mode + '/' + name + ')')];
  for (const [name, value] of entries) {
    assert.match(name, /^[A-Za-z0-9._/-]+$/);
    assert.ok(!name.split('/').includes('..') && !name.startsWith('/'));
    const path = join(target, name);
    mkdirSync(dirname(path), { recursive: true });
    writeFileSync(path, value);
  }
  writeFileSync(join(target,'index.md'), index.join('\n') + '\n');
}
