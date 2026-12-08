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
const MAX_RESOURCE_ATTEMPTS = 3;

function waitBeforeRetry(attempt: number, signal: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    if (signal.aborted) {
      reject(new DOMException('Download paused', 'AbortError'));
      return;
    }
    const timer = setTimeout(() => {
      signal.removeEventListener('abort', abort);
      resolve();
    }, 250 * attempt);
    const abort = () => {
      clearTimeout(timer);
      signal.removeEventListener('abort', abort);
      reject(new DOMException('Download paused', 'AbortError'));
    };
    signal.addEventListener('abort', abort, { once: true });
  });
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
    !manifest.entries.length || !Number.isFinite(manifest.totalBytes) ||
    manifest.entries.some(entry => !safeLocalUrl(entry.url) ||
      !/^[a-f0-9]{64}$/.test(entry.revision) || !Number.isSafeInteger(entry.bytes) || entry.bytes < 0 ||
      !['page', 'rsc', 'asset'].includes(entry.kind) || (entry.kind === 'rsc' && !safeLocalUrl(entry.route)))) {
    throw new Error('فهرست نسخه‌ی آفلاین معتبر نیست. صفحه را تازه کنید و دوباره تلاش کنید.');
  }
  if (new Set(manifest.entries.map(entry => entry.url)).size !== manifest.entries.length ||
    manifest.entries.reduce((sum, entry) => sum + entry.bytes, 0) !== manifest.totalBytes) {
    throw new Error('فهرست نسخه‌ی آفلاین کامل نیست. دوباره تلاش کنید.');
  }
  return manifest;
}

async function fetchWithTimeout(url: string, signal?: AbortSignal): Promise<Response> {
  const controller = new AbortController();
  const abort = () => controller.abort();
  if (signal?.aborted) controller.abort();
  signal?.addEventListener('abort', abort, { once: true });
  const timeout = setTimeout(abort, 30000);
  try {
    const response = await fetch(url, {
      cache: 'no-store', credentials: 'same-origin', signal: controller.signal,
      headers: { 'X-Offline-Prepare': '1' },
    });
    if (!response.ok) throw new Error(`دریافت «${url}» با پاسخ HTTP ${response.status} ناموفق بود.`);
    // Keep timeout and cancellation attached until the body has actually arrived.
    const body = await response.arrayBuffer();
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
  const response = await fetchWithTimeout(OFFLINE_MANIFEST_URL, signal);
  if (!response.ok) throw new Error('فهرست دانلود در دسترس نیست. اتصال را بررسی و دوباره تلاش کنید.');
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

async function verifiedResponse(response: Response | undefined, entry: OfflineEntry): Promise<Response | null> {
  if (!response?.ok || response.type === 'opaque') return null;
  // Every reused response is hashed again. A cached offline fallback must never
  // count as the requested chapter, and an update cannot mix different builds.
  const body = await response.arrayBuffer();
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
  return new Response(body, { status: 200, headers });
}

export async function prepareOfflinePackage(
  manifest: OfflineManifest,
  signal: AbortSignal,
  onProgress: (progress: OfflineProgress) => void,
): Promise<OfflineStatus> {
  return withDownloadLock(async () => {
    if (signal.aborted) throw new DOMException('Download paused', 'AbortError');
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
    const downloads = new AbortController();
    const pause = () => downloads.abort();
    signal.addEventListener('abort', pause, { once: true });
    if (signal.aborted) downloads.abort();
    async function download() {
      while (index < manifest.entries.length && !downloads.signal.aborted) {
        const entry = manifest.entries[index++];
        let lastError: unknown;
        let completed = false;
        // A transient CDN/origin failure must not cancel the other worker or
        // force the user to restart the whole package manually.
        for (let attempt = 1; attempt <= MAX_RESOURCE_ATTEMPTS && !downloads.signal.aborted; attempt++) {
          try {
            let response = await verifiedResponse(await cache.match(entry.url, { ignoreVary: true }), entry);
            if (!response) {
              // Reuse already-downloaded assets, including a previous complete package.
              response = await verifiedResponse(await caches.match(entry.url, {
                ignoreVary: true, ignoreSearch: entry.kind === 'asset',
              }), entry);
              if (!response) response = await verifiedResponse(await fetchWithTimeout(entry.url, downloads.signal), entry);
              if (!response) throw new Error(`محتوای «${entry.url}» با نسخه‌ی مورد انتظار مطابقت ندارد.`);
              if (downloads.signal.aborted) break;
              await cache.put(entry.url, response);
              // Read back and verify the durable copy before counting it as complete.
              const stored = await verifiedResponse(await cache.match(entry.url, { ignoreVary: true }), entry);
              if (!stored) {
                await cache.delete(entry.url);
                throw new Error(`فایل «${entry.url}» پس از ذخیره‌سازی قابل تأیید نبود.`);
              }
            }
            progress.completed++;
            progress.completedBytes += entry.bytes;
            onProgress({ ...progress });
            completed = true;
            lastError = undefined;
            break;
          } catch (error) {
            if (downloads.signal.aborted) {
              lastError = error;
              break;
            }
            lastError = error;
            const quotaExceeded = error instanceof DOMException && error.name === 'QuotaExceededError';
            if (attempt < MAX_RESOURCE_ATTEMPTS && !quotaExceeded) {
              try { await waitBeforeRetry(attempt, downloads.signal); }
              catch (pauseError) { lastError = pauseError; break; }
            } else break;
          }
        }
        if (!completed && !downloads.signal.aborted) failures.push({ entry, error: lastError });
      }
    }
    try {
      // Two requests at a time keep preparation from saturating normal browsing.
      // A failed entry is retried locally; it no longer aborts its healthy sibling.
      await Promise.all([download(), download()]);
    } finally {
      signal.removeEventListener('abort', pause);
    }
    if (signal.aborted) throw new DOMException('Download paused', 'AbortError');
    if (failures.length) {
      const details = failures.slice(0, 3).map(({ entry, error }) =>
        `«${entry.url}»: ${error instanceof Error ? error.message : 'خطای نامشخص'}`).join('؛ ');
      throw new Error(`دریافت ${failures.length.toLocaleString('fa-IR')} فایل پس از ${MAX_RESOURCE_ATTEMPTS} تلاش کامل نشد. ${details}. فایل‌های سالم حفظ شده‌اند؛ پس از رفع خطا «ادامه‌ی آماده‌سازی» را بزنید.`);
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
