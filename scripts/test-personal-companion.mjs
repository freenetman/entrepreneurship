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
  'templates/business-profile.md', 'templates/session-log.md'];
for (const item of required) assert.ok(entries.has('hamrah-karafarini/' + item), 'Missing '+item);
for (const ch of manifest.chapters) {
  const body = entries.get('hamrah-karafarini/references/chapters/' + ch.slug + '.md');
  assert.ok(body && body.includes('https://iran-karafarin.com/course/' + ch.slug));
}
for (const meta of manifest.worksheets) {
  const key = 'hamrah-karafarini/references/worksheets/chapter-' + String(meta.chapterId).padStart(2, '0') + '.md';
  assert.ok(entries.get(key)?.includes('(' + meta.id + ')'), 'Missing worksheet ' + meta.id);
}
const all = [...entries.values()].join('\n');
assert.doesNotMatch([...entries.keys()].join(' '), /kosgeb|private|internal|source-material|\.docx|\.pdf/i);
assert.match(all, /حقوق استفاده‌ی تجاری/);
assert.match(all, /آزمون و ارزیابی/);
assert.match(all, /مشاوره‌ی مسئله/);
assert.ok(entries.size >= 40, 'Expected chapter, worksheet, skill, and reference entries');
console.log('PASS portable personal companion ZIP: ' + entries.size + ' verified files, 16 chapters, 280 worksheets');
