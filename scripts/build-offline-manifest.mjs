import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdir, readFile, readdir, rm, stat, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { gzipSync } from 'node:zlib';

const root = process.cwd();
const publicDir = path.join(root, 'public');
const appDir = path.join(root, '.next/server/app');
const buildId = (await readFile(path.join(root, '.next/BUILD_ID'), 'utf8')).trim();
assert.match(buildId, /^[A-Za-z0-9_-]+$/, 'The offline package requires a safe Next build ID.');
const content = JSON.parse(await readFile(path.join(root, 'content/manifest.json'), 'utf8'));
const prerender = JSON.parse(await readFile(path.join(root, '.next/prerender-manifest.json'), 'utf8'));
assert.equal(prerender.routes['/sw.js'], undefined, 'The service worker route must run at request time.');
const worker = await stat(path.join(root, '.next/standalone/.next/serwist/sw.js'));
assert.ok(worker.size > 0, 'The standalone deployment must contain the compiled service worker.');
const routes = [
  '/', '/course', '/workbook', '/library', '/search', '/my-learning', '/memorial', '/about',
  ...content.chapters.map(chapter => {
    assert.match(chapter.slug, /^chapter-(?:0[1-9]|1[0-6])$/);
    return `/course/${chapter.slug}`;
  }),
  ...content.worksheets.map(worksheet => {
    assert.match(worksheet.id, /^W-(?:0[1-9]|1[0-6])-\d{2}$/);
    return `/workbook/${worksheet.id}`;
  }),
  '/offline',
];
assert.equal(new Set(routes).size, routes.length, 'Offline page routes must be unique.');
// Fail visibly when a new public page is introduced without adding it to the
// package. Metadata endpoints and internal errors are excluded.
const excludedRoutes = new Set(['/_global-error', '/_not-found', '/manifest.webmanifest', '/robots.txt', '/sitemap.xml']);
const includedRoutes = new Set(routes);
for (const route of Object.keys(prerender.routes)) {
  assert.ok(includedRoutes.has(route) || excludedRoutes.has(route), `Public page is missing from the offline package: ${route}`);
}

const dataRoot = path.join(publicDir, 'offline-data');
await rm(dataRoot, { recursive: true, force: true });
const dataDirectory = path.join(dataRoot, buildId);
await mkdir(dataDirectory, { recursive: true });
const entries = [];
let estimatedTransferBytes = 0;
const sha256 = bytes => createHash('sha256').update(bytes).digest('hex');

function addEntry(url, bytes, kind, route) {
  entries.push({ url, revision: sha256(bytes), bytes: bytes.byteLength, kind, ...(route ? { route } : {}) });
  const compressible = kind === 'page' || kind === 'rsc' || /\.(?:js|css|json|svg|webmanifest)$/i.test(url);
  estimatedTransferBytes += compressible ? Math.min(bytes.byteLength, gzipSync(bytes, { level: 6 }).byteLength) : bytes.byteLength;
}

for (const route of routes) {
  const record = prerender.routes[route];
  assert.ok(record && record.initialRevalidateSeconds === false, `Offline page must be fully static: ${route}`);
  const relative = route === '/' ? 'index' : route.slice(1);
  const html = await readFile(path.join(appDir, `${relative}.html`));
  const rsc = await readFile(path.join(appDir, `${relative}.rsc`));
  // Only the canonical FULL root response may be shared across flight variants.
  // Segment responses and state-dependent patches are deliberately excluded.
  const rootLine = rsc.toString('utf8').split('\n').find(line => line.startsWith('0:'));
  assert.ok(rootLine, `Missing full RSC root: ${route}`);
  const payload = JSON.parse(rootLine.slice(2));
  assert.equal(payload.b, buildId, `RSC build mismatch: ${route}`);
  assert.equal(payload.S, true, `RSC page is not prerendered: ${route}`);
  assert.equal(payload.i, false, `Intercepted routes need a separate offline contract: ${route}`);
  assert.equal(payload.c?.join('/'), route, `RSC route mismatch: ${route}`);
  assert.equal(payload.q, '', `Expected the canonical RSC response without a query: ${route}`);
  const { t: tree, h: head } = payload.t ?? {};
  assert.equal(tree?.s, '', `Expected a root-anchored RSC tree: ${route}`);
  assert.ok(tree.d?.r && tree.d.p === false && head?.r && head.p === false,
    `Expected complete RSC root and metadata: ${route}`);
  // Base64url avoids encoded slash handling and keeps names collision-free.
  // .txt gives Next's static server a compressible MIME type. The worker restores
  // text/x-component when serving the unchanged, hash-validated flight bytes.
  // Serve immutable build-owned HTML bytes instead of hashing the live route response.
  // CDN/proxy HTML rewriting can otherwise make an otherwise healthy page fail SHA-256.
  const pageFilename = `${Buffer.from(route).toString('base64url')}.html.txt`;
  await writeFile(path.join(dataDirectory, pageFilename), html);
  const rscFilename = `${Buffer.from(route).toString('base64url')}.rsc.txt`;
  await writeFile(path.join(dataDirectory, rscFilename), rsc);
  addEntry(`/offline-data/${buildId}/${pageFilename}`, html, 'page', route);
  addEntry(`/offline-data/${buildId}/${rscFilename}`, rsc, 'rsc', route);
}

async function* files(directory, relative = '') {
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    const name = relative ? `${relative}/${entry.name}` : entry.name;
    if (entry.isDirectory()) yield* files(path.join(directory, entry.name), name);
    else if (entry.isFile()) yield name;
  }
}

const assetExtension = /\.(?:js|css|json|woff2?|ttf|otf|svg|png|jpe?g|gif|webp|avif|ico|webmanifest)$/i;
for await (const name of files(path.join(root, '.next/static'))) {
  if (!assetExtension.test(name) || name.endsWith('.map')) continue;
  const url = '/_next/static/' + name.split('/').map(encodeURIComponent).join('/');
  addEntry(url, await readFile(path.join(root, '.next/static', name)), 'asset');
}

for await (const name of files(publicDir)) {
  if (/^(?:downloads|offline-data)\//.test(name) || /^(?:sw\.js(?:\.map)?|swe-worker-.*|offline-manifest\.json)$/.test(name)) continue;
  if (!assetExtension.test(name) || name.endsWith('.map')) continue;
  const url = '/' + name.split('/').map(encodeURIComponent).join('/');
  addEntry(url, await readFile(path.join(publicDir, name)), 'asset');
}
addEntry('/manifest.webmanifest', await readFile(path.join(appDir, 'manifest.webmanifest.body')), 'asset');

entries.sort((a, b) => a.url.localeCompare(b.url, 'en'));
assert.equal(new Set(entries.map(entry => entry.url)).size, entries.length, 'Offline resources must be unique.');
const version = `${buildId}-${sha256(JSON.stringify(entries)).slice(0, 12)}`;
const manifest = {
  schema: 1, version, buildId,
  pageCount: routes.length - 1, // The recovery fallback is not a course page.
  entries,
  totalBytes: entries.reduce((sum, entry) => sum + entry.bytes, 0),
  estimatedTransferBytes,
};
await writeFile(path.join(publicDir, 'offline-manifest.json'), JSON.stringify(manifest));
console.log(`Offline package: ${manifest.pageCount} pages, ${entries.length} resources, ${manifest.totalBytes} decoded bytes (${estimatedTransferBytes} estimated transfer bytes).`);
