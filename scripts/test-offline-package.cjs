const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const contentManifest = require('../content/manifest.json');
const glossary = require('../content/glossary.json');

const CONTROL_CACHE = 'entrepreneurship-offline-control-v1';
const CACHE_PREFIX = 'entrepreneurship-offline-v1-';
const ACTIVE_KEY = '/__offline__/active';
const DRAFT_KEY = '/__offline__/draft';
const SAVED_MANIFEST_KEY = '/__offline__/manifest';
const lateWorksheet = contentManifest.worksheets.at(-1);
const lateWorksheetPath = `/workbook/${lateWorksheet.id}`;
const lateChapterPath = `/course/${contentManifest.chapters.at(-1).slug}`;
const answer = 'پاسخ آفلاین مستقل در فصل شانزدهم';

async function snapshotCard(page, screenshotDir, phase) {
  if (!screenshotDir) return;
  fs.mkdirSync(screenshotDir, { recursive: true });
  for (const width of [390, 1440]) {
    await page.setViewportSize({ width, height: 1000 });
    await page.evaluate(async () => { await document.fonts.ready; });
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), true, `Offline card overflows at ${width}px`);
    await page.locator('.pwa-install-card').screenshot({ path: path.join(screenshotDir, `offline-package-${phase}-${width}.png`) });
  }
}

async function diagnostics(page, screenshotDir, label, error, pageErrors) {
  if (!page || page.isClosed()) return;
  console.error(`Offline package ${label}`, JSON.stringify({
    message: error.message,
    stack: error.stack,
    pageErrors,
    url: page.url(),
    state: await page.locator('[data-offline-state]').getAttribute('data-offline-state', { timeout: 1000 }).catch(() => null),
    notices: await page.locator('[role="alert"], .pwa-offline-download [role="status"]').allTextContents().catch(() => []),
  }));
  if (screenshotDir) {
    fs.mkdirSync(screenshotDir, { recursive: true });
    await page.screenshot({ path: path.join(screenshotDir, `offline-package-${label}-failure.png`), fullPage: true }).catch(() => {});
  }
}

async function activePackage(page) {
  return page.evaluate(async ({ controlName, activeKey, manifestKey }) => {
    const control = await caches.open(controlName);
    const response = await control.match(activeKey);
    if (!response) return null;
    const active = await response.json();
    const cache = await caches.open(active.cacheName);
    const manifest = await (await cache.match(manifestKey)).json();
    return { ...active, manifest, paths: (await cache.keys()).map(request => new URL(request.url).pathname) };
  }, { controlName: CONTROL_CACHE, activeKey: ACTIVE_KEY, manifestKey: SAVED_MANIFEST_KEY });
}

/** Prepare in a separate context while the origin is alive; retain only durable state. */
async function prepareOfflinePackageContext(browser, base, screenshotDir) {
  const context = await browser.newContext();
  const errors = [];
  context.on('page', page => page.on('pageerror', error => errors.push({
    url: page.url(), name: error.name, message: error.message, stack: error.stack,
  })));
  await context.addInitScript(() => {
    // Context init scripts also run in the initial opaque about:blank document.
    // Keep storage failures on the actual site observable, but skip that document.
    if (location.origin !== 'null') localStorage.setItem('entrepreneurship:install-prompt-seen:v1', '1');
    window.__offlinePrepareRequests = [];
    window.__offlinePrepareDelayMs = 0;
    window.__offlineCorruptUrl = null;
    window.__offlineCorrupted = false;
    window.__offlineFailUrl = null;
    window.__offlineFailCount = 0;
    window.__offlineFailRequests = [];
    const originalFetch = window.fetch.bind(window);
    // Intercept the caller, before its request reaches a real service worker.
    // Browser routing alone cannot intercept requests handled by a worker.
    window.fetch = async (input, init) => {
      const requestUrl = new URL(input instanceof Request ? input.url : String(input), location.href);
      const headers = new Headers(init?.headers ?? (input instanceof Request ? input.headers : undefined));
      if (headers.get('X-Offline-Prepare') === '1') {
        window.__offlinePrepareRequests.push(requestUrl.pathname);
        if (requestUrl.pathname !== '/offline-manifest.json') {
          const signal = init?.signal ?? (input instanceof Request ? input.signal : undefined);
          if (window.__offlinePrepareDelayMs > 0) await new Promise((resolve, reject) => {
            if (signal?.aborted) return reject(new DOMException('Test preparation paused', 'AbortError'));
            const finish = () => { signal?.removeEventListener('abort', abort); resolve(); };
            const timer = setTimeout(finish, window.__offlinePrepareDelayMs);
            const abort = () => { clearTimeout(timer); reject(new DOMException('Test preparation paused', 'AbortError')); };
            signal?.addEventListener('abort', abort, { once: true });
          });
          if (requestUrl.pathname === window.__offlineFailUrl && window.__offlineFailCount > 0) {
            window.__offlineFailCount--;
            window.__offlineFailRequests.push(requestUrl.pathname);
            return new Response('Synthetic temporary server error', { status: 503 });
          }
          if (requestUrl.pathname === window.__offlineCorruptUrl) {
            window.__offlineCorruptUrl = null;
            window.__offlineCorrupted = true;
            return new Response('Synthetic incomplete offline page', { status: 200, headers: { 'Content-Type': 'text/html' } });
          }
        }
      }
      return originalFetch(input, init);
    };
  });
  const page = await context.newPage();
  try {
    await page.goto(base + '/hamrah');
    await page.evaluate(() => navigator.serviceWorker.ready);
    await page.waitForFunction(() => navigator.serviceWorker.controller?.state === 'activated');
    await page.locator('[data-offline-state="empty"]').waitFor();
    const card = page.locator('[data-offline-state]');
    const manifest = await page.evaluate(async () => (await fetch('/offline-manifest.json')).json());
    const publicRoutes = [
      '/', '/workbook', '/search', '/library', '/my-learning', '/memorial', '/about', '/hamrah', '/contact', '/terms',
      ...contentManifest.chapters.map(chapter => '/course/' + chapter.slug),
      ...contentManifest.worksheets.map(worksheet => '/workbook/' + worksheet.id),
    ];
    const pages = manifest.entries.filter(entry => entry.kind === 'page');
    assert.ok(!pages.some(entry => entry.route === '/course'), 'The removed course landing must not remain in the offline package');
    assert.ok(pages.some(entry => entry.route === '/offline'), 'The downloadable package must include the fallback');
    assert.equal(manifest.pageCount, pages.filter(entry => entry.route !== '/offline').length);
    assert.ok(publicRoutes.every(route => pages.some(entry => entry.route === route && entry.url.startsWith('/offline-data/'))), 'Every page must use an immutable build-owned payload URL rather than the live route URL');
    assert.ok(pages.every(entry => entry.url.endsWith('.html.txt')), 'HTML page payloads must use a non-HTML transport extension to prevent CDN HTML rewriting');
    const aboutPagePayload = pages.find(entry => entry.route === '/about');
    // Probe the origin directly so the browser tracks only its own preparation requests.
    const aboutPayloadResponse = await fetch(new URL(aboutPagePayload.url, base), {
      headers: { 'X-Offline-Prepare': '1' },
      cache: 'no-store',
    });
    assert.equal(aboutPayloadResponse.status, 200);
    assert.match(aboutPayloadResponse.headers.get('content-type') || '', /text\/plain/i, 'Immutable HTML payload must be served as plain text, not transformed HTML');
    assert.equal((await aboutPayloadResponse.arrayBuffer()).byteLength, aboutPagePayload.bytes, 'Immutable page payload byte count must match the build manifest');
    assert.ok(publicRoutes.every(route => manifest.entries.some(entry => entry.kind === 'rsc' && entry.route === route)), 'Every public route needs its matching server-component payload for internal navigation');
    assert.ok(manifest.entries.some(entry => entry.url === '/search-index.json'));
    assert.ok(manifest.entries.some(entry => /\.woff2$/.test(entry.url)));
    const rasterAssets = manifest.entries.filter(entry => entry.kind === 'asset' && /\.(?:png|jpe?g|gif|webp|avif|ico)$/i.test(entry.url));
    assert.ok(rasterAssets.length > 0);
    assert.ok(rasterAssets.every(entry => entry.transport?.encoding === 'base64' &&
      entry.transport.url.startsWith(`/offline-data/${manifest.buildId}/assets/`) &&
      entry.transport.url.endsWith('.base64.txt')), 'Raster images need build-owned text payloads that hosting cannot optimize as images');
    const icon = rasterAssets.find(entry => entry.url === '/apple-touch-icon.png');
    assert.ok(icon);
    const iconPayload = await fetch(new URL(icon.transport.url, base));
    assert.equal(iconPayload.status, 200);
    assert.match(iconPayload.headers.get('content-type') || '', /text\/plain/i);
    const iconBytes = Buffer.from(await iconPayload.text(), 'base64');
    assert.equal(iconBytes.byteLength, icon.bytes);
    assert.equal(require('node:crypto').createHash('sha256').update(iconBytes).digest('hex'), icon.revision, 'Decoded raster transport bytes must match the original build hash');
    assert.ok(manifest.entries.every(entry => !/source-materials|kosgeb|\.(?:pdf|docx)(?:$|\?)/i.test(entry.url)), 'Private sources and deferred downloads must not enter the offline package');
    assert.deepEqual(await page.evaluate(() => window.__offlinePrepareRequests.filter(url => url !== '/offline-manifest.json')), [], 'Ordinary browsing must not trigger full content preparation');
    assert.equal(await page.evaluate(prefix => caches.keys().then(keys => keys.some(key => key.startsWith(prefix))), CACHE_PREFIX), false);
    assert.equal(await page.evaluate(route => caches.match(route).then(Boolean), lateWorksheetPath), false, 'An unopened late worksheet must not have been bulk-cached before consent');
    assert.ok(pages.every(entry => entry.url !== entry.route), 'No page payload should be downloaded from a mutable Next route URL');
    await snapshotCard(page, screenshotDir, 'initial');
    console.log('PASS offline inventory covers every route while ordinary browsing performs no bulk preparation');

    await page.evaluate(() => {
      window.__offlinePrepareDelayMs = 150;
      window.__offlinePrepareRequests = [];
      const button = Array.from(document.querySelectorAll('button')).find(item => item.textContent?.includes('آماده‌سازی آفلاین'));
      if (!button) throw new Error('The initial prepare button must exist');
      // Dispatch twice in one task to exercise the synchronous guard before React
      // has a chance to render the disabled/progress state.
      button.dispatchEvent(new MouseEvent('click', { bubbles: true }));
      button.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    });
    await page.waitForFunction(() => {
      const progress = document.querySelector('progress[aria-label="آماده‌سازی برای آفلاین"]');
      return progress && progress.value > 0 && progress.value < progress.max;
    });
    const manifestRequests = await page.evaluate(() => window.__offlinePrepareRequests.filter(url => url === '/offline-manifest.json').length);
    assert.equal(manifestRequests, 0, 'Resume/start must reuse the already-loaded manifest instead of fetching it again');
    await card.getByRole('button', { name: 'توقف دانلود' }).waitFor();
    await snapshotCard(page, screenshotDir, 'downloading');
    await card.getByRole('button', { name: 'توقف دانلود', exact: true }).click();
    await page.locator('[data-offline-state="partial"]').waitFor();
    assert.equal(await activePackage(page), null, 'A paused partial package must never become active');
    const draftPaths = await page.evaluate(async ({ controlName, draftKey }) => {
      const draft = await (await (await caches.open(controlName)).match(draftKey)).json();
      return (await (await caches.open(draft.cacheName)).keys()).map(request => new URL(request.url).pathname);
    }, { controlName: CONTROL_CACHE, draftKey: DRAFT_KEY });
    assert.ok(draftPaths.length > 1 && draftPaths.length <= manifest.entries.length, 'Cancellation must retain a real, incomplete draft');
    await page.reload();
    await page.locator('[data-offline-state="partial"]').waitFor();

    // Page bodies are now downloaded from immutable build-owned payload URLs;
    // inject failures at those actual manifest request paths, not the canonical route.
    const corruptEntry = manifest.entries.find(entry => entry.kind === 'page' && entry.route === lateWorksheetPath);
    const transientEntry = manifest.entries.find(entry => entry.kind === 'page' && entry.route === lateChapterPath);
    assert.ok(corruptEntry && transientEntry, 'The manifest must map immutable page payloads to their canonical routes');
    assert.equal(await page.evaluate(url => caches.match(url).then(Boolean), corruptEntry.url), false);
    await page.evaluate(({ corruptRoute, transientRoute }) => {
      window.__offlineCorruptUrl = corruptRoute;
      window.__offlineFailUrl = transientRoute;
      window.__offlineFailCount = 1;
    }, { corruptRoute: new URL(corruptEntry.url, base).pathname, transientRoute: new URL(transientEntry.url, base).pathname });
    await card.getByRole('button', { name: 'ادامه‌ی آماده‌سازی', exact: true }).click();
    await card.getByRole('alert').waitFor({ timeout: 180000 });
    await page.locator('[data-offline-state="partial"]').waitFor();
    assert.equal(await page.evaluate(() => window.__offlineCorrupted), true, 'The fixture must exercise response validation rather than an unrelated failure');
    assert.equal(await page.evaluate(() => window.__offlineFailRequests.length), 1, 'The transient failure fixture must be exercised exactly once');
    const requestsAfterFailure = await page.evaluate(({ route }) => window.__offlinePrepareRequests.filter(url => url === route).length, { route: new URL(transientEntry.url, base).pathname });
    assert.equal(requestsAfterFailure, 2, 'A transient HTTP 503 must be retried automatically for that resource');
    const retainedAfterFailure = await page.evaluate(async ({ controlName, draftKey }) => {
      const draft = await (await (await caches.open(controlName)).match(draftKey)).json();
      return (await (await caches.open(draft.cacheName)).keys()).map(request => new URL(request.url).pathname);
    }, { controlName: CONTROL_CACHE, draftKey: DRAFT_KEY });
    assert.equal(retainedAfterFailure.length, manifest.entries.length, 'One corrupt resource must not cancel the other downloads; every other resource should remain cached');
    assert.equal(await activePackage(page), null, 'A bad response must never produce a ready package');
    await card.getByRole('button', { name: 'ادامه‌ی آماده‌سازی', exact: true }).click();
    await page.locator('[data-offline-state="ready"]').waitFor({ timeout: 180000 });
    const active = await activePackage(page);
    assert.equal(active.manifest.version, manifest.version);
    assert.ok(manifest.entries.every(entry => active.paths.includes(entry.url)), 'Ready must mean every manifest entry is present');
    const cachedIcon = await page.evaluate(async ({ cacheName, url }) => {
      const response = await (await caches.open(cacheName)).match(url);
      return { type: response.headers.get('Content-Type'), bytes: (await response.arrayBuffer()).byteLength };
    }, { cacheName: active.cacheName, url: icon.url });
    assert.deepEqual(cachedIcon, { type: 'image/png', bytes: icon.bytes }, 'Image payloads must be restored under their normal URL and MIME type');
    assert.equal(await page.evaluate(async ({ controlName, draftKey }) => Boolean(await (await caches.open(controlName)).match(draftKey)), { controlName: CONTROL_CACHE, draftKey: DRAFT_KEY }), false);
    console.log('PASS pause/reload/resume and corrupt-response rejection without false ready status');

    await page.evaluate(async ({ cacheName, route }) => { await (await caches.open(cacheName)).delete(route); }, { cacheName: active.cacheName, route: manifest.entries.find(entry => entry.kind === 'page' && entry.route === lateChapterPath).url });
    await page.reload();
    await page.locator('[data-offline-state="partial"]').waitFor();
    assert.equal(await card.locator('.pwa-offline-ready').count(), 0, 'Evicted content must revoke the ready claim');
    await card.getByRole('button', { name: 'ادامه‌ی آماده‌سازی', exact: true }).click();
    await page.locator('[data-offline-state="ready"]').waitFor({ timeout: 180000 });
    await snapshotCard(page, screenshotDir, 'ready');
    assert.deepEqual(errors, [], 'Preparing the offline package must not cause browser runtime errors');

    // Prove the complete package can boot independently of ordinary browsing
    // caches. The legacy fallback test uses a different, untouched context.
    await page.evaluate(async ({ controlName, prefix }) => {
      for (const name of await caches.keys()) {
        if (name !== controlName && !name.startsWith(prefix)) await caches.delete(name);
      }
    }, { controlName: CONTROL_CACHE, prefix: CACHE_PREFIX });
    await page.close();
    console.log('PASS actual cache coverage detects a missing page and repairs it before a cold offline launch');
    return { context, errors };
  } catch (error) {
    await diagnostics(page, screenshotDir, 'preparation', error, errors);
    await context.close();
    throw error;
  }
}

async function downloadBackup(page) {
  const event = page.waitForEvent('download');
  await page.getByRole('button', { name: 'دریافت نسخه‌ی پشتیبان', exact: true }).click();
  return fs.readFileSync(await (await event).path(), 'utf8');
}

/** Run only after the caller has stopped the origin used by every context. */
async function testOfflinePackage(prepared, base, screenshotDir) {
  const { context, errors } = prepared;
  await context.setOffline(true);
  const page = await context.newPage();
  try {
    const home = await page.goto(base + '/');
    assert.equal(home?.status(), 200);
    assert.equal(home?.fromServiceWorker(), true);
    assert.match(home?.headers()['content-type'] || '', /text\/html/i, 'Service Worker must restore the HTML content type for offline document navigation');
    await page.locator('#home-title').waitFor();
    await page.waitForFunction(() => {
      const image = document.querySelector('header .site-brand-mark img');
      return image?.complete && image.naturalWidth > 0;
    });
    await page.evaluate(() => { window.__offlineDocumentToken = 'cold-offline-package'; });
    assert.equal(await page.locator('.learning-atlas details[open]').count(), 0, 'The cold offline home timeline must start collapsed');
    const chapterLink = page.locator(`.learning-chapter-link[href="${lateChapterPath}"]`);
    const chapterPanel = page.locator('.learning-atlas details').filter({ has: chapterLink });
    await chapterPanel.locator('summary').waitFor();
    if (!(await chapterPanel.evaluate(element => element.open))) {
      await chapterPanel.locator('summary').click();
    }
    await chapterLink.click();
    await page.waitForURL(url => url.pathname === lateChapterPath);
    await page.locator('.chapter-reader[data-reading-ready="true"]').waitFor();
    assert.equal(await page.evaluate(() => window.__offlineDocumentToken), 'cold-offline-package', 'Packaged RSC must support real internal navigation without full reloads');
    const initialHash = new URL(page.url()).hash;
    await page.locator('.reader-dock').getByRole('button', { name: 'بخش بعدی', exact: true }).click();
    await page.waitForURL(url => url.hash !== initialHash);
    await page.locator('.reader-complete-button').click();
    await page.waitForFunction(() => Number(document.querySelector('[aria-label="بخش‌های خوانده‌شده"]')?.getAttribute('aria-valuenow')) > 0);
    console.log('PASS cold home and an unseen late chapter work with only the package cache and no origin');

    await page.getByRole('link', { name: 'جستجو در دوره', exact: true }).click();
    const search = page.getByRole('searchbox', { name: 'جستجو', exact: true });
    await search.waitFor();
    await search.pressSequentially('خلق ارزش', { delay: 0 });
    assert.equal(await search.inputValue(), 'خلق ارزش');
    await page.waitForURL(url => url.searchParams.get('q') === 'خلق ارزش');
    await page.locator('a[href^="/library?term="]').first().waitFor();
    const lateTerm = glossary.at(-1).term;
    await page.evaluate(term => history.pushState(null, '', '/search?q=' + encodeURIComponent(term)), lateTerm);
    await page.waitForFunction(term => document.querySelector('input[aria-label="جستجو"]')?.value === term, lateTerm);
    await page.goBack();
    await page.waitForFunction(() => document.querySelector('input[aria-label="جستجو"]')?.value === 'خلق ارزش');
    await page.goForward();
    await page.waitForFunction(term => document.querySelector('input[aria-label="جستجو"]')?.value === term, lateTerm);
    await page.getByRole('button', { name: 'واژه‌نامه', exact: true }).click();
    await page.locator('a[href^="/library?term="]').filter({ hasText: lateTerm }).first().click();
    const glossarySearch = page.getByRole('searchbox', { name: 'جستجو در واژه‌نامه', exact: true });
    await glossarySearch.waitFor();
    await page.waitForFunction(term => document.querySelector('input[aria-label="جستجو در واژه‌نامه"]')?.value === term, lateTerm);
    assert.equal(await glossarySearch.inputValue(), lateTerm);
    await page.locator('#glossary dt').filter({ hasText: lateTerm }).first().waitFor();
    await glossarySearch.fill('');
    await page.waitForFunction(count => document.querySelectorAll('#glossary dt').length === count, glossary.length);
    assert.equal(await page.locator('#glossary dd').count(), glossary.length);
    assert.equal(await page.locator('#glossary a[href^="/course/"]').count(), glossary.length);
    assert.equal(await page.evaluate(() => window.__offlineDocumentToken), 'cold-offline-package');
    console.log('PASS offline search typing, query history, glossary deep links and all glossary definitions');

    // The full library is part of the installed package, including its tab shell.
    await page.getByRole('tab', { name: 'دانلود', exact: true }).click();
    await page.locator('#downloads a[href="/downloads/hamrah-personal.zip"]').waitFor({ state: 'visible' });
    await page.getByRole('tab', { name: 'راهنما و پیوست', exact: true }).click();
    await page.locator('#guides .source-guide').waitFor({ state: 'visible' });
    await page.getByRole('tab', { name: 'منابع', exact: true }).click();
    await page.locator('#references .source-list').waitFor({ state: 'visible' });
    await page.getByRole('tab', { name: 'واژه‌نامه', exact: true }).click();
    await glossarySearch.waitFor({ state: 'visible' });
    assert.equal(await page.locator('#glossary dd').count(), glossary.length);
    assert.equal(await page.evaluate(() => window.__offlineDocumentToken), 'cold-offline-package');
    console.log('PASS all library tabs and personal companion link remain visible during cold offline use');

    await page.goto(base + '/workbook');
    const worksheetLinks = page.locator('a[data-workbook-card]');
    await worksheetLinks.first().waitFor();
    const firstWorksheet = await worksheetLinks.first().getAttribute('href');
    await page.getByRole('button', { name: 'صفحه بعدی', exact: true }).click();
    await page.waitForURL(url => url.searchParams.get('page') === '2');
    await page.waitForFunction(first => document.querySelector('a[data-workbook-card]')?.getAttribute('href') !== first, firstWorksheet);
    await page.goBack();
    await page.waitForURL(url => !url.searchParams.has('page'));
    await page.waitForFunction(first => document.querySelector('a[data-workbook-card]')?.getAttribute('href') === first, firstWorksheet);
    await page.goForward();
    await page.waitForURL(url => url.searchParams.get('page') === '2');
    await page.locator('.workbook-scope-details > summary').click();
    await page.locator(`[data-workbook-chapter="${lateWorksheet.chapterId}"]`).click();
    await page.waitForURL(url => url.searchParams.get('chapter') === String(lateWorksheet.chapterId) && !url.searchParams.has('page'));
    await page.waitForFunction(chapterId => {
      const links = Array.from(document.querySelectorAll('a[data-workbook-card]'));
      return links.length === 12 && links.every(link => link.getAttribute('href')?.startsWith(`/workbook/W-${String(chapterId).padStart(2, '0')}-`));
    }, lateWorksheet.chapterId);
    await page.getByRole('button', { name: 'صفحه بعدی', exact: true }).click();
    await page.locator(`a[data-workbook-card][href="${lateWorksheetPath}"]`).click();
    await page.waitForURL(url => url.pathname === lateWorksheetPath);
    const answerInput = page.locator('.worksheet-page table :is(input, textarea)').nth(1);
    await answerInput.waitFor();
    await answerInput.fill(answer);
    await page.getByText('ذخیره شد ✓', { exact: true }).waitFor();
    const worksheetReload = await page.reload();
    assert.equal(worksheetReload?.fromServiceWorker(), true);
    await answerInput.waitFor();
    assert.equal(await answerInput.inputValue(), answer);
    await page.getByRole('button', { name: 'علامت‌گذاری به عنوان تکمیل‌شده', exact: true }).click();
    await page.getByRole('status').filter({ hasText: 'این تمرین را تکمیل‌شده علامت زده‌اید' }).waitFor();
    console.log('PASS offline workbook pagination/history, unseen late worksheet and persisted completion/answers');

    await page.goto(base + '/my-learning');
    await page.getByRole('button', { name: 'متوجه شدم', exact: true }).click();
    await page.getByRole('heading', { name: 'پیشرفت فصل‌ها', exact: true }).waitFor();
    await page.getByRole('link', { name: 'نصب و مدیریت داده‌ها', exact: true }).click();
    await page.waitForURL(url => url.pathname === '/hamrah' && url.hash === '#data-management');
    await page.locator('[data-offline-state="ready"]').waitFor();
    await page.evaluate(() => { window.__offlineHamrahToken = 'hamrah-history'; });
    const hamrahStart = page.getByRole('link', { name: 'شروع یادگیری (با یا بدون نصب)', exact: true });
    await hamrahStart.evaluate(element => element.scrollIntoView({ block: 'center', behavior: 'instant' }));
    const hamrahStartTop = await hamrahStart.evaluate(element => element.getBoundingClientRect().top);
    await hamrahStart.click();
    await page.waitForURL(url => url.pathname === '/' && url.hash === '#learning-path');
    await page.waitForFunction(() => {
      const rect = document.getElementById('learning-path')?.getBoundingClientRect();
      return rect && rect.top < innerHeight && rect.bottom > 0;
    });
    assert.equal(await page.evaluate(() => window.__offlineHamrahToken), 'hamrah-history', 'Hamrah must navigate to the curriculum using the packaged RSC');
    await page.goBack();
    await page.waitForURL(url => url.pathname === '/hamrah' && url.hash === '#data-management');
    await page.locator('[data-offline-state="ready"]').waitFor();
    await page.waitForFunction(top => {
      const rect = document.querySelector('#offline a[href="/#learning-path"]')?.getBoundingClientRect();
      return rect && rect.top >= 0 && rect.bottom <= innerHeight && Math.abs(rect.top - top) <= 100;
    }, hamrahStartTop);
    await page.goForward();
    await page.waitForURL(url => url.pathname === '/' && url.hash === '#learning-path');
    await page.goBack();
    await page.waitForURL(url => url.pathname === '/hamrah' && url.hash === '#data-management');
    await page.locator('[data-offline-state="ready"]').waitFor();
    const backup = await downloadBackup(page);
    assert.ok(backup.includes(answer) && backup.includes(lateWorksheet.id));
    assert.ok(JSON.parse(backup).progress.some(item => item.chapterId === lateWorksheet.chapterId));
    page.once('dialog', dialog => dialog.accept());
    await Promise.all([page.waitForEvent('load'), page.getByRole('button', { name: 'پاک کردن همه‌ی داده‌ها', exact: true }).click()]);
    await page.locator('[data-offline-state="ready"]').waitFor();
    await Promise.all([page.waitForEvent('load'), page.locator('input[type="file"]').setInputFiles({ name: 'offline-backup.json', mimeType: 'application/json', buffer: Buffer.from(backup) })]);
    await page.locator('[data-offline-state="ready"]').waitFor();
    await page.goto(base + lateWorksheetPath);
    await answerInput.waitFor();
    assert.equal(await answerInput.inputValue(), answer, 'Offline backup import must restore the exact saved worksheet answer');
    await page.locator('footer').getByRole('link', { name: 'یادبود', exact: true }).click();
    await page.getByRole('heading', { name: 'به یاد جانفدایان راه آزادی', exact: true }).waitFor();
    await page.waitForFunction(() => {
      const flag = document.querySelector('main img[src="/images/iran-lion-sun.svg"]');
      return flag?.complete && flag.naturalWidth > 0;
    });
    console.log('PASS offline progress, Hamrah data controls and the memorial with its local flag');

    await page.goto(base + '/hamrah');
    await page.locator('[data-offline-state="ready"]').waitFor();
    await page.getByRole('button', { name: 'حذف محتوای آفلاین', exact: true }).click();
    await page.locator('[data-offline-state="empty"]').waitFor();
    assert.ok((await downloadBackup(page)).includes(answer), 'Removing downloaded content must preserve learning data');
    assert.equal(await page.evaluate(() => localStorage.getItem('entrepreneurship:install-prompt-seen:v1')), '1');
    assert.equal(await page.evaluate(({ controlName, prefix }) => caches.keys().then(keys => keys.some(key => key === controlName || key.startsWith(prefix))), { controlName: CONTROL_CACHE, prefix: CACHE_PREFIX }), false);
    assert.deepEqual(errors, [], 'Full offline use must not raise browser runtime errors');
    console.log('PASS removing the offline package preserves answers and installation preferences');
  } catch (error) {
    await diagnostics(page, screenshotDir, 'usage', error, errors);
    throw error;
  } finally {
    await context.close();
  }
}

module.exports = { prepareOfflinePackageContext, testOfflinePackage };
