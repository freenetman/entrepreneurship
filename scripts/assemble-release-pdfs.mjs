import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const releases = [
  {
    id: 'book',
    filename: 'book.pdf',
    bytes: 5611063,
    chunks: 22,
    sha256: '73bf759c8f6be4ef79e054b771bda6916955a2aaaea1f8b75e8b728f9a0c2e7b',
  },
  {
    id: 'workbook',
    filename: 'workbook.pdf',
    bytes: 5074282,
    chunks: 20,
    sha256: '9040fac33a165c101c3a61a54f813080d886e47f3a781512aa65b5a5c8c05a9c',
  },
];

mkdirSync('public/downloads', { recursive: true });

for (const release of releases) {
  const directory = join('content', 'release-pdf-parts', release.id);
  const names = readdirSync(directory).filter(name => /^\\d{3}\\.bin$/.test(name)).sort();
  assert.equal(names.length, release.chunks, `Unexpected chunk count for ${release.filename}`);
  assert.deepEqual(names, Array.from({ length: release.chunks }, (_, index) => `${String(index).padStart(3, '0')}.bin`));

  const bytes = Buffer.concat(names.map(name => readFileSync(join(directory, name))));
  assert.equal(bytes.subarray(0, 5).toString(), '%PDF-', `Invalid PDF header: ${release.filename}`);
  assert.equal(bytes.length, release.bytes, `Unexpected PDF size: ${release.filename}`);
  assert.equal(createHash('sha256').update(bytes).digest('hex'), release.sha256, `PDF integrity check failed: ${release.filename}`);

  writeFileSync(join('public', 'downloads', release.filename), bytes);
  console.log(`Assembled ${release.filename}: ${bytes.length.toLocaleString('en-US')} bytes; SHA-256 verified.`);
}
