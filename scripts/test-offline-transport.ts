import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { fetchOfflineManifest, getOfflineStatus, prepareOfflinePackage } from '../lib/offline-package';
import { OFFLINE_CACHE_PREFIX, type OfflineEntry, type OfflineManifest } from '../lib/offline-shared';

const origin = 'https://offline-test.example';
const key = (request: RequestInfo | URL) => new URL(request instanceof Request ? request.url : String(request), origin).href;

class MemoryCache {
  private responses = new Map<string, Response>();
  async match(request: RequestInfo | URL) { return this.responses.get(key(request))?.clone(); }
  async put(request: RequestInfo | URL, response: Response) { this.responses.set(key(request), response.clone()); }
  async delete(request: RequestInfo | URL) { return this.responses.delete(key(request)); }
  async keys() { return [...this.responses.keys()].map(url => new Request(url)); }
}

class MemoryCacheStorage {
  private stores = new Map<string, MemoryCache>();
  async open(name: string) {
    let cache = this.stores.get(name);
    if (!cache) { cache = new MemoryCache(); this.stores.set(name, cache); }
    return cache;
  }
  async has(name: string) { return this.stores.has(name); }
  async delete(name: string) { return this.stores.delete(name); }
  async keys() { return [...this.stores.keys()]; }
  async match(request: RequestInfo | URL) {
    for (const cache of this.stores.values()) {
      const response = await cache.match(request);
      if (response) return response;
    }
  }
}

const png = readFileSync('public/apple-touch-icon.png');
const revision = (bytes: Uint8Array) => createHash('sha256').update(bytes).digest('hex');
const asset: OfflineEntry = {
  url: '/apple-touch-icon.png', revision: revision(png), bytes: png.length, kind: 'asset',
  transport: { url: '/offline-data/test-build/assets/icon.base64.txt', encoding: 'base64', contentType: 'image/png' },
};
const manifestFor = (entry: OfflineEntry, version = 'test-build-v1'): OfflineManifest => ({
  schema: 1, version, buildId: 'test-build', pageCount: 0, entries: [entry],
  totalBytes: entry.bytes, estimatedTransferBytes: entry.bytes,
});

const originalGlobals = new Map<string, PropertyDescriptor | undefined>();
for (const name of ['window', 'location', 'navigator', 'caches', 'fetch']) originalGlobals.set(name, Object.getOwnPropertyDescriptor(globalThis, name));
const setGlobal = (name: string, value: unknown) => Object.defineProperty(globalThis, name, { value, configurable: true, writable: true });
let stores: MemoryCacheStorage;
let requests: string[];
let networkPayload: string;
let networkManifest: unknown;

function reset() {
  stores = new MemoryCacheStorage();
  requests = [];
  networkPayload = png.toString('base64');
  networkManifest = manifestFor(asset);
  setGlobal('window', {});
  setGlobal('location', { origin });
  setGlobal('navigator', { serviceWorker: { controller: { postMessage() {} } } });
  setGlobal('caches', stores);
  setGlobal('fetch', async (input: RequestInfo | URL) => {
    const url = new URL(key(input));
    requests.push(url.pathname);
    if (url.pathname === '/offline-manifest.json') return Response.json(networkManifest);
    if (url.pathname === asset.transport!.url) return new Response(networkPayload, {
      headers: { 'Content-Type': 'text/plain; charset=utf-8' },
    });
    // A host can return a healthy image with different bytes. This fixture must
    // not be accepted for the original build hash, nor requested by the fix.
    if (url.pathname === asset.url) return new Response(Buffer.concat([png, Buffer.from('hosting rewrite')]), {
      headers: { 'Content-Type': 'image/png' },
    });
    return new Response('Not found', { status: 404 });
  });
}

async function prepare(manifest: OfflineManifest) {
  return prepareOfflinePackage(manifest, new AbortController().signal, () => {});
}

async function main() {
  try {
    reset();
    const { transport: _transport, ...legacyAsset } = asset;
    await assert.rejects(prepare(manifestFor(legacyAsset)), /مطابقت ندارد/);
    assert.equal((await getOfflineStatus()).active, null, 'Changed image bytes must never activate a legacy package');
    assert.deepEqual(requests, [asset.url]);

    reset();
    const ordinaryCache = await stores!.open('ordinary-image-cache');
    await ordinaryCache.put(asset.url, new Response(Buffer.concat([png, Buffer.from('hosting rewrite')]), {
      headers: { 'Content-Type': 'image/png' },
    }));
    const manifest = await fetchOfflineManifest();
    const status = await prepare(manifest);
    assert.equal(status.active?.complete, true, 'The package must complete despite a transformed ordinary image cache');
    assert.deepEqual(requests!, ['/offline-manifest.json', asset.transport!.url], 'Download the build-owned payload, not the transformed public image');
    const cache = await stores!.open(status.active!.cacheName);
    const restored = await cache.match(asset.url);
    assert.equal(restored?.headers.get('Content-Type'), 'image/png', 'The cached original URL must remain usable as an image');
    assert.equal(restored?.headers.get('X-Offline-Revision'), asset.revision);
    assert.deepEqual(Buffer.from(await restored!.arrayBuffer()), png, 'Cache decoded bytes, never base64 text');
    assert.equal(await cache.match(asset.transport!.url), undefined, 'Transport URLs must not replace original cache keys');

    requests = [];
    await prepare(manifest);
    assert.deepEqual(requests, [], 'Resuming a verified package reuses binary cache entries without decoding them again');

    // An update must retain the preceding complete package when a new payload is
    // canonical base64 but carries the wrong bytes, even with the expected length.
    const updatedBytes = Buffer.from(png);
    updatedBytes[updatedBytes.length - 1] ^= 1;
    const update = manifestFor({ ...asset, revision: revision(updatedBytes) }, 'test-build-v2');
    await assert.rejects(prepare(update), /مطابقت ندارد/);
    assert.equal((await getOfflineStatus()).active?.manifest.version, manifest.version);
    assert.equal(await (await stores!.open(OFFLINE_CACHE_PREFIX + update.version)).match(asset.url), undefined);

    reset();
    networkPayload = '<html>Gateway error</html>';
    await assert.rejects(prepare(manifestFor(asset)), /مطابقت ندارد/);
    assert.equal((await getOfflineStatus()).active, null, 'An HTML response cannot become a valid image');

    reset();
    networkManifest = manifestFor({ ...asset, transport: { ...asset.transport!, url: 'https://another-origin.example/image.txt' } });
    await assert.rejects(fetchOfflineManifest(), /معتبر نیست/);
    networkManifest = manifestFor({ ...asset, transport: { ...asset.transport!, contentType: 'text/html' } });
    await assert.rejects(fetchOfflineManifest(), /معتبر نیست/);
    console.log('Offline transport passed: transformed images rejected, immutable payloads decoded and hashed, correct cached MIME/URL, safe resume and failed-update retention.');
  } finally {
    for (const [name, descriptor] of originalGlobals) {
      if (descriptor) Object.defineProperty(globalThis, name, descriptor);
      else Reflect.deleteProperty(globalThis, name);
    }
  }
}

main().catch(error => { console.error(error); process.exitCode = 1; });
