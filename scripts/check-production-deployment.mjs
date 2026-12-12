import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';

const origin = 'https://iran-karafarin.com';
const manifest = JSON.parse(await readFile(new URL('../content/manifest.json', import.meta.url), 'utf8'));
const chapters = manifest.chapters.map(c => '/course/' + c.slug);
const exercises = manifest.worksheets.map(w => '/workbook/' + w.id);
const publicPaths = ['/', '/workbook', '/library', '/about', '/hamrah', '/contact', '/terms', '/memorial', ...chapters, ...exercises];
const utilityPaths = ['/search', '/my-learning', '/offline'];
const failures = [];
async function check(name, run) {
  try { await run(); console.log('PASS ' + name); }
  catch (error) { failures.push(name); console.error('FAIL ' + name + ': ' + error.message); }
}
async function request(url, method = 'GET') {
  return fetch(url, { method, redirect: 'manual', signal: AbortSignal.timeout(15000), headers: { 'User-Agent': 'IranKarafarin-DeploymentCheck/1.0', 'Cache-Control': 'no-cache' } });
}
async function redirect(start, expected, method = 'GET') {
  let url = new URL(start);
  const target = new URL(expected);
  for (let hop = 0; hop < 4; hop++) {
    const r = await request(url, method);
    await r.body?.cancel();
    if (r.status === 200) {
      assert.ok(hop > 0, 'Expected a permanent redirect');
      assert.equal(url.origin + url.pathname + url.hash, target.origin + target.pathname + target.hash);
      return;
    }
    assert.ok([301,308].includes(r.status), 'Expected permanent redirect, got ' + r.status);
    const location = r.headers.get('location');
    assert.ok(location, 'Missing Location');
    const next = new URL(location, url);
    assert.ok(['iran-karafarin.com','www.iran-karafarin.com'].includes(next.hostname) && ['http:','https:'].includes(next.protocol) && !next.port && !next.username && !next.password, 'Unexpected redirect destination');
    assert.deepEqual([...next.searchParams], [...target.searchParams], 'Query changed');
    assert.ok(next.href !== url.href, 'Redirect loop');
    url = next;
  }
  assert.fail('Too many redirects');
}
function attr(tag, name) {
  const match = tag.match(new RegExp('\\b' + name + '\\s*=\\s*(?:"([^"]*)"|\\x27([^\\x27]*)\\x27)', 'i'));
  return match?.[1] ?? match?.[2];
}
async function html(path, indexable) {
  const r = await request(origin + path);
  assert.equal(r.status, 200);
  assert.match(r.headers.get('content-type') || '', /text\/html/i);
  const body = await r.text();
  const links = body.match(/<link\b[^>]*>/gi) || [];
  const metas = body.match(/<meta\b[^>]*>/gi) || [];
  const canonical = attr(links.find(t => attr(t,'rel') === 'canonical') || '', 'href');
  assert.ok(canonical, 'Missing canonical URL');
  assert.equal(new URL(canonical).href, new URL(path, origin).href);
  const robots = attr(metas.find(t => attr(t,'name') === 'robots') || '', 'content') || '';
  const tokens = robots.toLowerCase().split(/[,\s]+/);
  assert.ok(tokens.includes(indexable ? 'index' : 'noindex'), 'Unexpected robots metadata: ' + robots);
  assert.ok(tokens.includes('follow'));
  if (indexable) {
    assert.ok(!tokens.includes('noindex'));
    assert.doesNotMatch(r.headers.get('x-robots-tag') || '', /\bnoindex\b/i);
  }
  assert.match(body, /<h1\b/i);
  return body;
}
const query = '?source=deployment-check&term=flow%20%26%20value&tag=a&tag=b';
for (const suffix of ['', query]) for (const method of ['GET','HEAD']) {
  await check(method + ' legacy /course' + suffix, () => redirect(origin + '/course' + suffix, origin + '/' + suffix, method));
}
await check('Legacy trailing slash', () => redirect(origin + '/course/' + query, origin + '/' + query));
await check('HTTPS www', () => redirect('https://www.iran-karafarin.com' + chapters[0] + query, origin + chapters[0] + query));
await check('HTTP to HTTPS', () => redirect('http://iran-karafarin.com' + chapters[0] + query, origin + chapters[0] + query));
await check('HTTP www', () => redirect('http://www.iran-karafarin.com' + chapters[0] + query, origin + chapters[0] + query));
await check('Home timeline', async () => {
  const body = await html('/', true);
  assert.ok(body.includes('مسیر یادگیری با ۴ گام در ۱۶ فصل!'));
  for (const path of chapters) assert.ok(body.includes('href="' + path + '"'), 'Missing chapter link: ' + path);
});
for (const path of ['/about','/hamrah','/contact','/terms','/library','/workbook','/memorial',chapters[0],chapters.at(-1),exercises[0],exercises.at(-1)]) await check(path, () => html(path,true));
for (const path of utilityPaths) await check(path, () => html(path,false));
await check('robots.txt', async () => {
  const r = await request(origin + '/robots.txt'); assert.equal(r.status,200);
  const body = await r.text(); assert.match(body,/^Sitemap:\s*https:\/\/iran-karafarin\.com\/sitemap\.xml\s*$/mi);
  assert.doesNotMatch(body,/^Disallow:\s*\/\s*$/mi);
});
await check('Production sitemap', async () => {
  const r = await request(origin + '/sitemap.xml'); assert.equal(r.status,200);
  const urls = [...(await r.text()).matchAll(/<loc>(.*?)<\/loc>/g)].map(m=>m[1]);
  assert.deepEqual(urls.sort(), publicPaths.map(p=>origin+p).sort());
});
await check('Service worker', async () => {
  const r = await request(origin+'/sw.js'); assert.equal(r.status,200);
  assert.match(r.headers.get('content-type')||'',/javascript/i);
  assert.match(r.headers.get('cache-control')||'',/no-cache|no-store/i);
  assert.equal(r.headers.get('service-worker-allowed'),'/');
  await r.body?.cancel();
});
await check('Offline manifest and sample immutable payloads', async () => {
  const r = await request(origin+'/offline-manifest.json'); assert.equal(r.status,200);
  const m = await r.json(); assert.equal(m.schema,1); assert.ok(Array.isArray(m.entries));
  const routes = [...publicPaths,...utilityPaths].sort();
  for (const kind of ['page','rsc']) assert.deepEqual(m.entries.filter(e=>e.kind===kind).map(e=>e.route).sort(),routes);
  assert.equal(new Set(m.entries.map(e=>e.url)).size,m.entries.length);
  for (const e of [m.entries.find(e=>e.kind==='page' && e.route==='/'),m.entries.find(e=>e.kind==='rsc' && e.route===chapters.at(-1))]) {
    assert.ok(e && e.url.startsWith('/offline-data/') && !e.url.startsWith('//'));
    const res = await request(origin+e.url); assert.equal(res.status,200);
    const bytes = Buffer.from(await res.arrayBuffer());
    assert.equal(bytes.length,e.bytes);
    assert.equal(createHash('sha256').update(bytes).digest('hex'),e.revision);
  }
});
for (const path of ['/downloads/book.pdf','/downloads/workbook.pdf']) await check('PDF HEAD '+path, async()=>{
  const r=await request(origin+path,'HEAD'); assert.equal(r.status,200);
  assert.match(r.headers.get('content-type')||'',/application\/pdf/i);
});
if (failures.length) { console.error(failures.length+' deployment checks failed: '+failures.join(', ')); process.exitCode=1; }
else console.log('Production deployment smoke checks passed.');
