import assert from 'node:assert/strict';
import { readFileSync, statSync } from 'node:fs';
import { inflateRawSync } from 'node:zlib';
import path from 'node:path';

const archivePath = path.join(process.cwd(), 'public/downloads/hamrah-personal.zip');
const bytes = readFileSync(archivePath);
assert.ok(statSync(archivePath).size > 20000, 'Companion ZIP cannot be empty');
const manifest = JSON.parse(readFileSync('content/manifest.json', 'utf8'));
const entries = new Map();
let cursor = 0;
while (cursor + 4 <= bytes.length && bytes.readUInt32LE(cursor) === 0x04034b50) {
  const method = bytes.readUInt16LE(cursor + 8);
  const zipped = bytes.readUInt32LE(cursor + 18);
  const uncompressed = bytes.readUInt32LE(cursor + 22);
  const nameLength = bytes.readUInt16LE(cursor + 26);
  const extraLength = bytes.readUInt16LE(cursor + 28);
  const filename = bytes.subarray(cursor + 30, cursor + 30 + nameLength).toString('utf8');
  assert.match(filename, /^hamrah-karafarini\/[A-Za-z0-9._/-]+$/, 'Archive path must be safe and portable');
  assert.ok(!entries.has(filename), 'Duplicate path in ZIP');
  const start = cursor + 30 + nameLength + extraLength;
  const compressed = bytes.subarray(start, start + zipped);
  const contents = method === 8 ? inflateRawSync(compressed) : compressed;
  assert.equal(contents.length, uncompressed, 'ZIP entry must round-trip');
  entries.set(filename, contents.toString('utf8'));
  cursor = start + zipped;
}
assert.equal(bytes.readUInt32LE(cursor), 0x02014b50, 'ZIP must contain central directory');
const required = ['SKILL.md', 'README.md', 'LICENSE-CONTENT.md', 'references/catalog.md',
  'references/glossary.md', 'references/references.md',
  'templates/business-profile.md', 'templates/session-log.md', 'references/knowledge-map.md',
  'references/consulting-playbooks.md', 'references/examples.md'];
for (const item of required) assert.ok(entries.has('hamrah-karafarini/' + item), 'Missing '+item);
for (const ch of manifest.chapters) {
  const body = entries.get('hamrah-karafarini/references/chapters/' + ch.slug + '.md');
  assert.ok(body && body.includes('https://iran-karafarin.com/course/' + ch.slug));
}
const mapping = JSON.parse(readFileSync('companion/worksheet-section-map.json', 'utf8'));
assert.deepEqual(Object.keys(mapping).sort(), manifest.worksheets.map(w => w.id).sort());
const catalog = entries.get('hamrah-karafarini/references/catalog.md');
for (const meta of manifest.worksheets) {
  const key = 'hamrah-karafarini/references/worksheets/chapter-' + String(meta.chapterId).padStart(2, '0') + '.md';
  const worksheet = entries.get(key)?.split(/\n---\n/).find(part => part.includes('(' + meta.id + ')'));
  assert.ok(worksheet, 'Missing worksheet ' + meta.id);
  const line = worksheet.split('\n').find(s => s.startsWith('درس‌های مرتبط (نگاشت مشاوره‌ای پیشنهادی):'));
  const catalogLine = catalog.split('\n').find(s => s.startsWith('- [' + meta.id + ' —'));
  assert.ok(line && catalogLine, 'Missing lesson references for ' + meta.id);
  const lessonIds = mapping[meta.id];
  const chapter = entries.get('hamrah-karafarini/references/chapters/' + meta.chapterSlug + '.md');
  assert.deepEqual(line.match(/\bch\d{2}-s\d+(?:-\d+)?\b/g), lessonIds, 'Incorrect worksheet mapping ' + meta.id);
  assert.deepEqual(catalogLine.match(/\bch\d{2}-s\d+(?:-\d+)?\b/g), lessonIds, 'Incorrect catalog mapping ' + meta.id);
  for (const id of lessonIds) assert.ok(chapter?.includes('(' + id + ')'), 'Unknown lesson ' + id);
}
const all = [...entries.values()].join('\n');
assert.doesNotMatch([...entries.keys()].join(' '), /kosgeb|private|internal|source-material|\.docx|\.pdf/i);
assert.match(all, /حقوق استفاده‌ی تجاری/);
assert.match(all, /آزمون و ارزیابی/);
assert.match(all, /مشاوره‌ی مسئله/);
assert.equal(entries.size, 43, 'Expected only the approved chapter, worksheet, skill, reference and template entries');
assert.match(entries.get('hamrah-karafarini/SKILL.md'), /مشاور شخصی و متخصص/);
assert.match(entries.get('hamrah-karafarini/SKILL.md'), /سؤال ساده را مستقیم پاسخ بده/);
const skill = entries.get('hamrah-karafarini/SKILL.md');
const readme = entries.get('hamrah-karafarini/README.md');
const frontmatter = skill.match(/^---\nname: ([^\n]+)\ndescription: ([^\n]+)\n---\n/);
assert.ok(frontmatter, 'Skill metadata must be portable');
assert.match(frontmatter[1], /^[a-z0-9-]{1,64}$/);
assert.equal(frontmatter[1], 'hamrah-karafarini');
assert.ok([...frontmatter[2]].length <= 200, 'Keep skill description within the intended 200-character portability budget');
assert.match(skill, /نصب مهارت، مدل خاص، اشتراک پولی/);
assert.match(skill, /اگر فقط SKILL\.md را در اختیار داری/);
assert.match(skill, /اگر فهرست و نقشه‌ی دانش در دسترس نیستند|وقتی فهرست و نقشه‌ی دانش در دسترس نیستند/);
assert.match(readme, /گفت‌وگوی عادی، با یا بدون پروژه/);
assert.match(readme, /فقط فایل `SKILL\.md` را به گفت‌وگو اضافه کنید/);
assert.match(readme, /حداکثر سه فایل برای یک مسئله‌ی مشخص/);
assert.match(readme, /فقط دستورالعمل در دسترس است/);
assert.match(readme, /نسخه‌ی جداگانه‌ای برای حساب رایگان یا پولی وجود ندارد/);
for (const filename of readme.match(/references\/(?:chapters|worksheets)\/chapter-\d{2}\.md/g) ?? []) {
  assert.ok(entries.has('hamrah-karafarini/' + filename), 'Missing onboarding example file ' + filename);
}
const site = readFileSync('app/hamrah/page.tsx', 'utf8');
assert.match(site, /SKILL\.md یا کپی متن آن در یک گفت‌وگوی عادی/);
assert.match(site, /اشتراک پولی شرط شروع نیست/);
const evaluation = readFileSync('companion/evaluation/scenarios.md', 'utf8');
for (let i=1;i<=8;i++) assert.match(evaluation, new RegExp('\\| P0'+i+' \\|'));
assert.match(evaluation, /آزمایش نشده/);
for (const name of ['references/knowledge-map.md','references/consulting-playbooks.md','references/examples.md']) {
  const text = entries.get('hamrah-karafarini/' + name);
  for (const id of text.match(/\b(?:ch\d{2}-s\d+(?:-\d+)?|W-\d{2}-\d{2})\b/g) ?? []) {
    if (id.startsWith('W-')) assert.ok(Object.hasOwn(mapping, id), 'Invalid worksheet reference: ' + id);
    else assert.ok(entries.get('hamrah-karafarini/references/chapters/chapter-' + id.slice(2,4) + '.md')?.includes('(' + id + ')'), 'Invalid lesson reference: ' + id);
  }
}
console.log('PASS portable personal companion ZIP: ' + entries.size + ' verified files, 16 chapters, 280 worksheets');
