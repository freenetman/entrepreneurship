import {
  OFFLINE_ACTIVE_KEY, OFFLINE_CACHE_PREFIX, OFFLINE_CONTROL_CACHE, OFFLINE_DRAFT_KEY,
  OFFLINE_MANIFEST_URL, OFFLINE_SAVED_MANIFEST_KEY,
  type OfflineEntry, type OfflineManifest,
} from './offline-shared';

interface SavedPackage {
  cacheName: string;
  savedAt: string;
  previousCacheName?: string;
}

export interface OfflineSnapshot extends SavedPackage {
  manifest: OfflineManifest;
  complete: boolean;
  completedBytes: number;
}

export interface OfflineStatus {
  active: OfflineSnapshot | null;
  draft: OfflineSnapshot | null;
}

export interface OfflineProgress {
  completedBytes: number;
  totalBytes: number;
  completed: number;
  total: number;
}

const REVISION_HEADER = 'X-Offline-Revision';
const DOWNLOAD_LOCK = 'entrepreneurship-offline-download';
const REQUEST_ATTEMPTS = 3;
const DOWNLOAD_CONCURRENCY = 6;
const RASTER_CONTENT_TYPES = new Set(['image/png', 'image/jpeg', 'image/gif', 'image/webp', 'image/avif', 'image/x-icon']);

class OfflineRequestError extends Error {
  constructor(message: string, readonly retryable: boolean) {
    super(message);
    this.name = 'OfflineRequestError';
  }
}

export function supportsOfflinePackage() {
  return process.env.NODE_ENV === 'production' && window.isSecureContext &&
    'caches' in window && 'serviceWorker' in navigator && Boolean(window.crypto?.subtle);
}

function safeLocalUrl(value: unknown): value is string {
  return typeof value === 'string' && value.startsWith('/') && !value.startsWith('//') &&
    new URL(value, location.origin).origin === location.origin && !value.includes('#');
}

function readManifest(value: unknown): OfflineManifest {
  const manifest = value as OfflineManifest;
  if (!manifest || manifest.schema !== 1 || typeof manifest.version !== 'string' ||
    !/^[a-zA-Z0-9_-]+$/.test(manifest.version) || !Array.isArray(manifest.entries) ||
    typeof manifest.buildId !== 'string' || !/^[a-zA-Z0-9_-]+$/.test(manifest.buildId) ||
    !manifest.entries.length || !Number.isFinite(manifest.totalBytes) ||
    manifest.entries.some(entry => !safeLocalUrl(entry.url) ||
      !/^[a-f0-9]{64}$/.test(entry.revision) || !Number.isSafeInteger(entry.bytes) || entry.bytes < 0 ||
      !['page', 'rsc', 'asset'].includes(entry.kind) || (entry.kind === 'rsc' && !safeLocalUrl(entry.route)) ||
      (entry.transport !== undefined && (entry.kind !== 'asset' || entry.transport?.encoding !== 'base64' ||
        !safeLocalUrl(entry.transport.url) || !entry.transport.url.startsWith(`/offline-data/${manifest.buildId}/assets/`) ||
        !entry.transport.url.endsWith('.base64.txt') || !RASTER_CONTENT_TYPES.has(entry.transport.contentType))))) {
    throw new Error('فهرست نسخه‌ی آفلاین معتبر نیست. صفحه را تازه کنید و دوباره تلاش کنید.');
  }
  if (new Set(manifest.entries.map(entry => entry.url)).size !== manifest.entries.length ||
    manifest.entries.reduce((sum, entry) => sum + entry.bytes, 0) !== manifest.totalBytes) {
    throw new Error('فهرست نسخه‌ی آفلاین کامل نیست. دوباره تلاش کنید.');
  }
  return manifest;
}

function abortError() {
  return new DOMException('Download paused', 'AbortError');
}

function waitBeforeRetry(milliseconds: number, signal?: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) {
      reject(abortError());
      return;
    }
    const timer = setTimeout(() => {
      signal?.removeEventListener('abort', onAbort);
      resolve();
    }, milliseconds);
    const onAbort = () => {
      clearTimeout(timer);
      reject(abortError());
    };
    signal?.addEventListener('abort', onAbort, { once: true });
  });
}

async function withRequestRetry<T>(operation: () => Promise<T>, signal?: AbortSignal): Promise<T> {
  for (let attempt = 0; attempt < REQUEST_ATTEMPTS; attempt++) {
    if (signal?.aborted) throw abortError();
    try {
      return await operation();
    } catch (error) {
      if (signal?.aborted) throw abortError();
      if (!(error instanceof OfflineRequestError) || !error.retryable || attempt === REQUEST_ATTEMPTS - 1) {
        throw error;
      }
      await waitBeforeRetry(300 * (attempt + 1), signal);
    }
  }
  throw new Error('دریافت فایل پس از چند تلاش ناموفق بود.');
}

async function fetchWithTimeout(url: string, signal?: AbortSignal): Promise<Response> {
  const controller = new AbortController();
  const abort = () => controller.abort();
  let timedOut = false;
  if (signal?.aborted) controller.abort();
  signal?.addEventListener('abort', abort, { once: true });
  const timeout = setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, 30000);
  try {
    let response: Response;
    try {
      response = await fetch(url, {
        cache: 'no-store', credentials: 'same-origin', signal: controller.signal,
        headers: { 'X-Offline-Prepare': '1' },
      });
    } catch (error) {
      if (signal?.aborted) throw abortError();
      if (timedOut) throw new OfflineRequestError('زمان دریافت یکی از فایل‌ها به پایان رسید؛ دوباره تلاش می‌کنیم.', true);
      if (error instanceof TypeError) throw new OfflineRequestError('دریافت یکی از فایل‌ها موقتاً ناموفق بود؛ دوباره تلاش می‌کنیم.', true);
      throw error;
    }
    if (!response.ok) {
      const retryable = response.status === 408 || response.status === 425 ||
        response.status === 429 || response.status >= 500;
      throw new OfflineRequestError(
        'دریافت یکی از فایل‌های این نسخه ناموفق بود (HTTP ' + response.status + ').',
        retryable,
      );
    }
    // Keep timeout and cancellation attached until the body has actually arrived.
    let body: ArrayBuffer;
    try {
      body = await response.arrayBuffer();
    } catch (error) {
      if (signal?.aborted) throw abortError();
      if (timedOut) throw new OfflineRequestError('زمان دریافت محتوای یکی از فایل‌ها به پایان رسید؛ دوباره تلاش می‌کنیم.', true);
      if (error instanceof TypeError) throw new OfflineRequestError('دریافت محتوای یکی از فایل‌ها ناقص بود؛ دوباره تلاش می‌کنیم.', true);
      throw error;
    }
    const headers = new Headers(response.headers);
    headers.delete('content-encoding');
    headers.delete('content-length');
    return new Response(body, { status: response.status, headers });
  } finally {
    clearTimeout(timeout);
    signal?.removeEventListener('abort', abort);
  }
}

export async function fetchOfflineManifest(signal?: AbortSignal): Promise<OfflineManifest> {
  const response = await withRequestRetry(() => fetchWithTimeout(OFFLINE_MANIFEST_URL, signal), signal);
  return readManifest(await response.json());
}

async function readSnapshot(saved: SavedPackage | undefined): Promise<OfflineSnapshot | null> {
  if (!saved?.cacheName?.startsWith(OFFLINE_CACHE_PREFIX) || !await caches.has(saved.cacheName)) return null;
  const cache = await caches.open(saved.cacheName);
  const response = await cache.match(OFFLINE_SAVED_MANIFEST_KEY);
  if (!response) return null;
  const manifest = readManifest(await response.json());
  // Read actual coverage, not just a localStorage flag or a stale success marker.
  const keys = new Set((await cache.keys()).map(request => new URL(request.url).pathname));
  const present = manifest.entries.filter(entry => keys.has(entry.url));
  return { ...saved, manifest, complete: present.length === manifest.entries.length,
    completedBytes: present.reduce((sum, entry) => sum + entry.bytes, 0) };
}

export async function getOfflineStatus(): Promise<OfflineStatus> {
  if (!await caches.has(OFFLINE_CONTROL_CACHE)) return { active: null, draft: null };
  const control = await caches.open(OFFLINE_CONTROL_CACHE);
  const [active, draft] = await Promise.all([control.match(OFFLINE_ACTIVE_KEY), control.match(OFFLINE_DRAFT_KEY)]);
  return {
    active: await readSnapshot(active ? await active.json() : undefined),
    draft: await readSnapshot(draft ? await draft.json() : undefined),
  };
}

function notifyWorker() {
  navigator.serviceWorker.controller?.postMessage({ type: 'OFFLINE_PACKAGE_CHANGED' });
  if ('BroadcastChannel' in window) {
    const channel = new BroadcastChannel(DOWNLOAD_LOCK);
    channel.postMessage('changed');
    channel.close();
  }
}

async function withDownloadLock<T>(task: () => Promise<T>): Promise<T> {
  if (!navigator.locks) return task();
  return navigator.locks.request(DOWNLOAD_LOCK, { ifAvailable: true }, lock => {
    if (!lock) throw new Error('آماده‌سازی در یک زبانه‌ی دیگر در حال انجام است. از همان زبانه ادامه دهید.');
    return task();
  });
}

async function verifiedResponse(response: Response | undefined, entry: OfflineEntry, fromDownload = false): Promise<Response | null> {
  if (!response?.ok || response.type === 'opaque') return null;
  // Every reused response is hashed again. A cached offline fallback must never
  // count as the requested chapter, and an update cannot mix different builds.
  let body: ArrayBuffer;
  if (fromDownload && entry.transport) {
    const encoded = await response.text();
    // Check the encoded size before decoding and accept only canonical base64.
    // A rewritten/error document must never be treated as an image payload.
    if (encoded.length !== Math.ceil(entry.bytes / 3) * 4 || /[^A-Za-z0-9+/=]/.test(encoded)) return null;
    try {
      const decoded = atob(encoded);
      if (btoa(decoded) !== encoded) return null;
      body = Uint8Array.from(decoded, character => character.charCodeAt(0)).buffer;
    } catch { return null; }
  } else {
    body = await response.arrayBuffer();
  }
  if (body.byteLength !== entry.bytes) return null;
  const digest = await crypto.subtle.digest('SHA-256', body);
  const revision = Array.from(new Uint8Array(digest), byte => byte.toString(16).padStart(2, '0')).join('');
  if (revision !== entry.revision) return null;
  const headers = new Headers(response.headers);
  // Fetch exposes decoded bytes; retaining a transport encoding/length would be incorrect.
  headers.delete('content-encoding');
  headers.delete('content-length');
  headers.delete('vary');
  headers.set(REVISION_HEADER, revision);
  if (entry.kind === 'rsc') headers.set('content-type', 'text/x-component');
  if (entry.transport) headers.set('content-type', entry.transport.contentType);
  return new Response(body, { status: 200, headers });
}

export async function prepareOfflinePackage(
  manifest: OfflineManifest,
  signal: AbortSignal,
  onProgress: (progress: OfflineProgress) => void,
): Promise<OfflineStatus> {
  return withDownloadLock(async () => {
    if (signal.aborted) throw abortError();
    if (!navigator.serviceWorker.controller) {
      throw new Error('آماده‌سازی مرورگر هنوز کامل نشده است. چند لحظه بعد دوباره تلاش کنید یا صفحه را تازه کنید.');
    }
    const previous = await getOfflineStatus();
    const cacheName = OFFLINE_CACHE_PREFIX + manifest.version;
    // Discard abandoned versions before a new attempt can be blocked by their size.
    // Current and preceding complete builds remain usable throughout an update.
    for (const name of await caches.keys()) {
      if (name.startsWith(OFFLINE_CACHE_PREFIX) && name !== cacheName &&
        name !== previous.active?.cacheName && name !== previous.active?.previousCacheName) await caches.delete(name);
    }
    const control = await caches.open(OFFLINE_CONTROL_CACHE);
    const cache = await caches.open(cacheName);
    // Keep an incomplete download resumable; publishing it as active happens last.
    await cache.put(OFFLINE_SAVED_MANIFEST_KEY, Response.json(manifest));
    await control.put(OFFLINE_DRAFT_KEY, Response.json({ cacheName, savedAt: new Date().toISOString() }));
    const existing = new Set((await cache.keys()).map(request => new URL(request.url).pathname));
    const remainingBytes = manifest.entries.filter(entry => !existing.has(entry.url)).reduce((sum, entry) => sum + entry.bytes, 0);
    const estimate = await navigator.storage?.estimate?.().catch(() => undefined);
    if (estimate?.quota && estimate.usage !== undefined && estimate.quota - estimate.usage < remainingBytes * 1.15) {
      throw new Error('فضای کافی برای نسخه‌ی آفلاین وجود ندارد. کمی از فضای دستگاه را آزاد کنید و دوباره ادامه دهید.');
    }
    // Best effort only: denial does not make an otherwise complete package fail.
    void navigator.storage?.persist?.().catch(() => false);

    const progress: OfflineProgress = { completed: 0, total: manifest.entries.length, completedBytes: 0, totalBytes: manifest.totalBytes };
    onProgress({ ...progress });
    let index = 0;
    const failures: Array<{ entry: OfflineEntry; error: unknown }> = [];
    let fatalError: unknown = null;
    const downloads = new AbortController();
    const pause = () => downloads.abort();
    signal.addEventListener('abort', pause, { once: true });
    if (signal.aborted) downloads.abort();

    async function download() {
      while (index < manifest.entries.length && !downloads.signal.aborted) {
        const entry = manifest.entries[index++];
        try {
          let response = await verifiedResponse(await cache.match(entry.url, { ignoreVary: true }), entry);
          if (!response) {
            // Reuse already-downloaded assets, including a previous complete package.
            response = await verifiedResponse(await caches.match(entry.url, {
              ignoreVary: true, ignoreSearch: entry.kind === 'asset',
            }), entry);
            if (!response) {
              // Retry transient request/timeout errors for this entry only. A single
              // failed URL must not cancel the other worker or discard its progress.
              response = await withRequestRetry(async () => {
                const fetched = await fetchWithTimeout(entry.transport?.url ?? entry.url, downloads.signal);
                const verified = await verifiedResponse(fetched, entry, true);
                if (!verified) throw new Error('محتوای دریافت‌شده با نسخه‌ی مورد انتظار مطابقت ندارد: ' + entry.url);
                return verified;
              }, downloads.signal);
            }
            if (downloads.signal.aborted) return;
            await cache.put(entry.url, response);
            // Verify the persisted copy, not only the network response, before progress advances.
            const stored = await verifiedResponse(await cache.match(entry.url, { ignoreVary: true }), entry);
            if (!stored) {
              await cache.delete(entry.url);
              throw new Error('محتوای ذخیره‌شده با نسخه‌ی مورد انتظار مطابقت ندارد: ' + entry.url);
            }
            response = stored;
          }
          progress.completed++;
          progress.completedBytes += entry.bytes;
          onProgress({ ...progress });
        } catch (error) {
          if (signal.aborted || downloads.signal.aborted) return;
          if (error instanceof DOMException && error.name === 'QuotaExceededError') {
            fatalError = error;
            downloads.abort();
            return;
          }
          failures.push({ entry, error });
          // Continue with the remaining URLs. A later retry can resume only the
          // entries that are still absent; verified cache entries are preserved.
        }
      }
    }

    try {
      // Six concurrent requests use HTTP/2 multiplexing more efficiently while
      // keeping a conservative per-origin ceiling for normal browsing.
      await Promise.all(Array.from({ length: DOWNLOAD_CONCURRENCY }, () => download()));
    } finally {
      signal.removeEventListener('abort', pause);
    }
    if (signal.aborted) throw abortError();
    if (fatalError) throw fatalError;
    if (failures.length) {
      const first = failures[0];
      const reason = first.error instanceof Error ? first.error.message : 'خطای نامشخص';
      throw new Error(
        'دریافت ' + failures.length + ' مورد کامل نشد. فایل‌های دریافت‌شده حفظ شده‌اند؛ «ادامه‌ی آماده‌سازی» را بزنید. نخستین مورد: ' +
        first.entry.url + ' — ' + reason,
      );
    }
    const keys = new Set((await cache.keys()).map(request => new URL(request.url).pathname));
    if (progress.completed !== manifest.entries.length || manifest.entries.some(entry => !keys.has(entry.url))) {
      throw new Error('آماده‌سازی کامل نشد. برای دریافت بخش‌های باقی‌مانده، ادامه را بزنید.');
    }
    const previousCacheName = previous.active?.cacheName === cacheName
      ? previous.active.previousCacheName : previous.active?.complete ? previous.active.cacheName : undefined;
    await control.put(OFFLINE_ACTIVE_KEY, Response.json({ cacheName, savedAt: new Date().toISOString(), previousCacheName }));
    await control.delete(OFFLINE_DRAFT_KEY);
    notifyWorker();
    // Retain the preceding complete build, including its hashed assets, for open tabs.
    // Failed/cancelled updates never reach this cleanup and cannot erase the active build.
    for (const name of await caches.keys()) {
      if (name.startsWith(OFFLINE_CACHE_PREFIX) && name !== cacheName && name !== previousCacheName) await caches.delete(name);
    }
    return getOfflineStatus();
  });
}

export async function removeOfflinePackage(): Promise<void> {
  return withDownloadLock(async () => {
    // This namespace contains downloaded content only. Learning IndexedDB,
    // installation preferences, and the ordinary browsing cache are independent.
    await caches.delete(OFFLINE_CONTROL_CACHE);
    notifyWorker();
    for (const name of await caches.keys()) {
      if (name.startsWith(OFFLINE_CACHE_PREFIX)) await caches.delete(name);
    }
  });
}

export function offlineErrorMessage(error: unknown): string {
  if (error instanceof DOMException && error.name === 'QuotaExceededError') {
    return 'فضای ذخیره‌سازی کافی نیست. مقداری فضا آزاد کنید و آماده‌سازی را ادامه دهید؛ پاسخ‌ها و نسخه‌ی آفلاین قبلی حفظ شده‌اند.';
  }
  if (error instanceof TypeError || (error instanceof DOMException && error.name === 'AbortError')) {
    return 'دریافت متوقف شد. اتصال را بررسی کنید و ادامه را بزنید؛ بخش‌های دریافت‌شده حفظ شده‌اند.';
  }
  return error instanceof Error ? error.message : 'آماده‌سازی انجام نشد. دوباره تلاش کنید.';
}
