const assert = require('node:assert/strict');

const seenKey = 'entrepreneurship:install-prompt-seen:v1';
const visitKey = 'entrepreneurship:install-visit:v1';
const clockStart = new Date('2026-12-11T00:00:00Z');

async function waitForVisit(page, pathname, secondPage = false) {
  // The fake window clock is paused. Poll from Node so React's route effect can settle
  // without moving the thirty-second boundary that these scenarios are checking.
  const deadline = Date.now() + 10_000;
  while (Date.now() < deadline) {
    const recorded = await page.evaluate(({ key, pathname, secondPage }) => {
      const visit = JSON.parse(sessionStorage.getItem(key) ?? 'null');
      return location.pathname === pathname && visit !== null
        && (secondPage ? visit.visitedSecondPage === true : visit.firstPath === pathname);
    }, { key: visitKey, pathname, secondPage });
    if (recorded) return;
    await new Promise(resolve => setTimeout(resolve, 20));
  }
  assert.fail('Navigation and install-visit observation did not settle for ' + pathname);
}

async function preparePage(context, base, path = '/hamrah') {
  const page = await context.newPage();
  // pauseAt must be in the future of installation; freeze before loading app timers.
  await page.clock.install({ time: new Date(clockStart.getTime() - 60_000) });
  await page.clock.pauseAt(clockStart);
  await page.goto(base + path);
  if (path === '/hamrah') await page.locator('[data-pwa-ready="true"]').waitFor();
  else await page.waitForLoadState('networkidle');
  await waitForVisit(page, new URL(base + path).pathname);
  return page;
}

async function openHamrahFromNavigation(page) {
  await page.getByRole('navigation', { name: 'ناوبری اصلی', exact: true }).getByRole('link', { name: 'همراه!', exact: true }).click();
  await page.locator('[data-pwa-ready="true"]').waitFor();
  await waitForVisit(page, '/hamrah', true);
}

async function openLibraryFromNavigation(page) {
  await page.getByRole('navigation', { name: 'ناوبری اصلی', exact: true }).getByRole('link', { name: 'کتابخانه', exact: true }).click();
  await page.getByRole('heading', { name: 'کتابخانه‌ی دوره', exact: true }).waitFor();
  await waitForVisit(page, '/library', true);
}

// Render the real app at its public origin, but route every request to the isolated local server.
// Analytics configuration is synthetic and all Google tag requests are intercepted.
async function testConsentPriority(newContext, base, registerCleanup) {
  if (!['localhost', '127.0.0.1', '[::1]'].includes(new URL(base).hostname)) return;
  const publicOrigin = 'https://iran-karafarin.com';
  async function assertPendingRegistration(page) {
    const state = await page.evaluate(async () => ({
      calls: window.__consentFixtureRegisterCalls ?? [],
      registrations: (await navigator.serviceWorker.getRegistrations()).length,
      controlling: navigator.serviceWorker.controller !== null,
    }));
    assert.ok(state.calls.includes(publicOrigin + '/sw.js'), 'The fixture must intercept the real SerwistProvider registration attempt.');
    assert.equal(state.registrations, 0, 'The synthetic public origin must not register a native worker.');
    assert.equal(state.controlling, false, 'No native worker may control the consent fixture.');
  }
  async function consentContext(delayConfiguration = false) {
    const context = await newContext();
    // Model registration still pending, rather than Playwright's block-mode
    // register() that resolves undefined. Keep the SW capability for installation
    // UI, but never invoke native registration on the synthetic public origin.
    // Real service-worker/offline behavior is exercised by the ordinary contexts.
    await context.addInitScript(origin => {
      if (location.origin !== origin || !('serviceWorker' in navigator)) return;
      const calls = window.__consentFixtureRegisterCalls = [];
      Object.defineProperty(navigator.serviceWorker, 'register', {
        configurable: true,
        value: scriptURL => {
          calls.push(new URL(String(scriptURL), location.href).href);
          return new Promise(() => {});
        },
      });
    }, publicOrigin);
    const tagRequests = [];
    let releaseConfiguration;
    const configurationReady = delayConfiguration ? new Promise(resolve => { releaseConfiguration = resolve; }) : Promise.resolve();
    const activeHandlers = new Set();
    let closing = false;
    let closePromise;
    const close = () => closePromise ??= (async () => {
      // Keep the same route registered until close: new requests are denied,
      // while existing fetch/fulfill pairs finish before their responses are disposed.
      closing = true;
      releaseConfiguration?.();
      const failures = [];
      while (activeHandlers.size) {
        const settled = await Promise.allSettled([...activeHandlers]);
        failures.push(...settled.filter(result => result.status === 'rejected').map(result => result.reason));
      }
      await context.close();
      if (failures.length) throw new AggregateError(failures, 'Consent fixture routing failed during cleanup.');
    })();
    registerCleanup(context, close);
    const handleRoute = async route => {
      const url = new URL(route.request().url());
      if (url.origin !== publicOrigin) tagRequests.push(url.href);
      if (closing || url.origin !== publicOrigin) {
        await route.abort('blockedbyclient');
        return;
      }
      if (url.pathname === '/api/analytics-config') {
        await configurationReady;
        await route.fulfill({ contentType: 'application/json', body: JSON.stringify({ measurementId: 'G-TEST123456' }) });
        return;
      }
      // Keep API-side fetching on loopback. These fixture routes need no redirects;
      // reject them because browser routing may skip later URLs in a redirect chain.
      const response = await route.fetch({ url: base + url.pathname + url.search, maxRedirects: 0 });
      if ([301, 302, 303, 307, 308].includes(response.status())) {
        await route.abort('blockedbyclient');
        assert.fail('Unexpected redirect in isolated consent fixture: ' + response.status() + ' ' + (response.headers().location ?? '(missing Location)'));
      }
      await route.fulfill({ response });
    };
    // A single stable handler prevents both routing gaps and double-handling
    // during teardown. Track it before its first asynchronous operation starts.
    await context.route('**/*', route => {
      const task = Promise.resolve().then(() => handleRoute(route)).finally(() => activeHandlers.delete(task));
      activeHandlers.add(task);
      return task;
    });
    return { context, tagRequests, releaseConfiguration, close };
  }

  const firstVisit = await consentContext();
  const page = await preparePage(firstVisit.context, publicOrigin);
  await assertPendingRegistration(page);
  const consent = page.locator('.analytics-consent-dialog');
  // The clock is paused: this fails if an artificial startup timeout is reintroduced.
  await consent.waitFor({ state: 'visible' });
  assert.equal(await page.locator('.pwa-install-dialog').isVisible(), false);
  assert.deepEqual(firstVisit.tagRequests, [], 'No Google tag may load before consent.');
  await consent.getByRole('button', { name: 'رد کردن', exact: true }).click();
  await consent.waitFor({ state: 'hidden' });
  await page.getByRole('button', { name: 'تنظیمات حریم خصوصی و آمار بازدید', exact: true }).waitFor();
  await openLibraryFromNavigation(page);
  await page.clock.fastForward(30_000);
  await page.locator('.pwa-install-dialog').waitFor({ state: 'visible' });
  assert.equal(await page.locator('dialog[open]').count(), 1);
  assert.deepEqual(firstVisit.tagRequests, [], 'Declining analytics must keep the tag disabled.');
  await firstVisit.close();

  const slowConfiguration = await consentContext(true);
  const slowPage = await preparePage(slowConfiguration.context, publicOrigin);
  await assertPendingRegistration(slowPage);
  await openLibraryFromNavigation(slowPage);
  await slowPage.clock.fastForward(30_000);
  assert.equal(await slowPage.locator('.pwa-install-dialog').isVisible(), false, 'Pending analytics configuration must keep priority over installation.');
  slowConfiguration.releaseConfiguration();
  const delayedConsent = slowPage.locator('.analytics-consent-dialog');
  await delayedConsent.waitFor({ state: 'visible' });
  await slowPage.clock.fastForward(10_000);
  assert.equal(await slowPage.locator('.pwa-install-dialog').isVisible(), false, 'An unanswered consent dialog must never be covered by installation.');
  assert.equal(await slowPage.locator('dialog[open]').count(), 1);
  await delayedConsent.getByRole('button', { name: 'رد کردن', exact: true }).click();
  await delayedConsent.waitFor({ state: 'hidden' });
  await slowPage.getByRole('button', { name: 'تنظیمات حریم خصوصی و آمار بازدید', exact: true }).waitFor();
  await slowPage.clock.fastForward(5000);
  await slowPage.locator('.pwa-install-dialog').waitFor({ state: 'visible' });
  assert.equal(await slowPage.locator('dialog[open]').count(), 1);
  assert.deepEqual(slowConfiguration.tagRequests, []);
  await slowConfiguration.close();
  console.log('PASS analytics consent opens immediately and keeps priority through slow configuration and install eligibility');
}

async function installCandidate(page, behavior = 'choice') {
  await page.evaluate(behavior => {
    const event = new Event('beforeinstallprompt', { cancelable: true });
    event.__syntheticPwaTest = true;
    window.__pwaPromptCalls = 0;
    event.userChoice = new Promise(resolve => { window.__resolvePwaChoice = resolve; });
    event.prompt = async () => {
      window.__pwaPromptCalls += 1;
      if (behavior === 'error') throw new Error('Synthetic native prompt failure');
    };
    window.dispatchEvent(event);
    window.__pwaDefaultPrevented = event.defaultPrevented;
  }, behavior);
}

async function testPwaInstall(browser, base) {
  // Clock control applies to the window only; service-worker registration remains real.
  const contexts = [];
  const contextCleanups = new Map();
  const errors = [];
  async function newContext(options = {}) {
    const context = await browser.newContext(options);
    context.on('page', page => page.on('pageerror', error => errors.push(error.message)));
    await context.addInitScript(() => window.addEventListener('beforeinstallprompt', event => {
      if (!event.__syntheticPwaTest) { event.preventDefault(); event.stopImmediatePropagation(); }
    }));
    contexts.push(context);
    return context;
  }
  try {
    const context = await newContext();
    const page = await preparePage(context, base);
    const suggestion = page.locator('.pwa-install-dialog');
    await page.clock.fastForward(31_000);
    assert.equal(await suggestion.isVisible(), false, 'Thirty seconds alone must not show installation on the first page.');
    await page.goto(base + '/hamrah#offline');
    await page.clock.fastForward(5000);
    assert.equal(await suggestion.isVisible(), false, 'An anchor change must not count as a second page.');
    await page.reload();
    await page.locator('[data-pwa-ready="true"]').waitFor();
    await page.clock.fastForward(5000);
    assert.equal(await suggestion.isVisible(), false, 'Reloading the first page must not count as navigation to a second page.');
    await openLibraryFromNavigation(page);
    await page.clock.fastForward(1);
    await suggestion.waitFor({ state: 'visible' });
    assert.equal(await page.evaluate(key => localStorage.getItem(key), seenKey), '1');
    await page.keyboard.press('Shift+Tab');
    assert.equal(await page.evaluate(() => document.activeElement?.getAttribute('href')), '/hamrah#offline');
    await page.keyboard.press('Tab');
    assert.equal(await page.evaluate(() => document.activeElement?.getAttribute('aria-label')), 'بستن پیشنهاد نصب');
    await page.keyboard.press('Escape');
    await suggestion.waitFor({ state: 'hidden' });
    await openHamrahFromNavigation(page);
    await page.reload();
    await page.locator('[data-pwa-ready="true"]').waitFor();
    await page.clock.fastForward(31_000);
    assert.equal(await suggestion.isVisible(), false, 'The suggestion must not return after reload.');

    page.once('dialog', dialog => dialog.accept());
    await Promise.all([
      page.waitForEvent('load'),
      page.getByRole('button', { name: 'پاک کردن همه‌ی داده‌ها', exact: true }).click(),
    ]);
    await page.locator('[data-pwa-ready="true"]').waitFor();
    await page.clock.fastForward(31_000);
    assert.equal(await suggestion.isVisible(), false, 'Learning-data reset must preserve the install preference.');
    assert.equal(await page.evaluate(key => localStorage.getItem(key), seenKey), '1');
    console.log('PASS install suggestion requires a second page, appears once and survives reload/data reset');

    const timing = await newContext();
    const timingPage = await preparePage(timing, base, '/library');
    await timingPage.clock.fastForward(10_000);
    await openHamrahFromNavigation(timingPage);
    await timingPage.clock.fastForward(19_999);
    assert.equal(await timingPage.locator('.pwa-install-dialog').isVisible(), false, 'A second page must still wait until thirty seconds.');
    await timingPage.clock.fastForward(1);
    await timingPage.locator('.pwa-install-dialog').waitFor({ state: 'visible' });
    await timing.close();
    console.log('PASS install timing respects the exact thirty-second boundary across client navigation');

    await installCandidate(page);
    assert.equal(await page.evaluate(() => window.__pwaDefaultPrevented), true);
    await page.getByRole('button', { name: 'نصب', exact: true }).click();
    assert.equal(await page.evaluate(() => window.__pwaPromptCalls), 1);
    assert.equal(await page.getByRole('button', { name: 'نصب', exact: true }).count(), 0);
    await page.evaluate(() => window.__resolvePwaChoice({ outcome: 'dismissed', platform: '' }));
    await page.getByRole('status').filter({ hasText: 'نصب انجام نشد' }).waitFor();
    assert.equal(await page.locator('[data-pwa-installed]').getAttribute('data-pwa-installed'), 'false');
    await page.clock.fastForward(6000);
    assert.equal(await suggestion.isVisible(), false, 'Rejecting native installation must not trigger another suggestion.');

    await installCandidate(page, 'error');
    await page.getByRole('button', { name: 'نصب', exact: true }).click();
    await page.getByRole('status').filter({ hasText: 'پنجره‌ی نصب باز نشد' }).waitFor();
    assert.equal(await page.evaluate(() => window.__pwaPromptCalls), 1);

    await installCandidate(page);
    await page.getByRole('button', { name: 'نصب', exact: true }).click();
    await page.evaluate(() => window.__resolvePwaChoice({ outcome: 'accepted', platform: 'web' }));
    await page.getByRole('status').filter({ hasText: 'درخواست نصب تأیید شد' }).waitFor();
    assert.equal(await page.locator('[data-pwa-installed]').getAttribute('data-pwa-installed'), 'false', 'Acceptance alone must not fabricate confirmed installation.');
    await page.evaluate(() => window.dispatchEvent(new Event('appinstalled')));
    await page.locator('[data-pwa-installed="true"]').waitFor();
    await page.getByRole('status').filter({ hasText: 'برنامه نصب شد' }).waitFor();
    await installCandidate(page);
    assert.equal(await page.getByRole('button', { name: 'نصب', exact: true }).count(), 0);
    console.log('PASS native prompt is consumed once, handles refusal/error, and confirms installation by event');

    const ios = await newContext({
      viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true,
      userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 26_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.0 Mobile/15E148 Safari/604.1',
    });
    // Chromium under test is only emulating the iOS flow, not claiming Safari installation.
    const iosPage = await preparePage(ios, base, '/memorial');
    await iosPage.clock.fastForward(31_000);
    assert.equal(await iosPage.locator('.pwa-install-dialog').isVisible(), false);
    assert.equal(await iosPage.evaluate(key => localStorage.getItem(key), seenKey), null, 'Memorial must not consume the one-time suggestion.');
    await iosPage.goto(base + '/hamrah');
    await iosPage.locator('[data-pwa-ready="true"]').waitFor();
    await waitForVisit(iosPage, '/hamrah', true);
    await iosPage.clock.fastForward(1);
    await iosPage.locator('.pwa-install-dialog').waitFor({ state: 'visible' });
    await iosPage.locator('.pwa-install-dialog').getByRole('button', { name: 'راهنما', exact: true }).click();
    await iosPage.locator('.pwa-install-dialog').getByRole('heading', { name: 'نصب روی آیفون و آیپد', exact: true }).waitFor();
    assert.ok((await iosPage.locator('.pwa-install-dialog').innerText()).includes('افزودن به صفحه‌ی اصلی'));
    await iosPage.keyboard.press('Escape');
    const helpButton = iosPage.getByRole('button', { name: 'راهنما', exact: true });
    assert.equal(await helpButton.getAttribute('aria-expanded'), 'false');
    await helpButton.click();
    await iosPage.locator('#pwa-card-guide').getByRole('heading', { name: 'قبل از قطع اینترنت', exact: true }).waitFor();
    const guideText = await iosPage.locator('#pwa-card-guide').innerText();
    assert.ok(guideText.includes('آماده‌سازی آفلاین'));
    assert.ok(guideText.includes('نصب برنامه اختیاری است و به‌تنهایی محتوا را دانلود نمی‌کند'));
    assert.ok(guideText.includes('همگام‌سازی ابری ندارند'));
    assert.equal(await iosPage.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), true);
    console.log('PASS memorial stays quiet and iOS fallback explains installation, offline limits and backup');

    const standalone = await newContext();
    await standalone.addInitScript(() => Object.defineProperty(navigator, 'standalone', { configurable: true, value: true }));
    const appPage = await preparePage(standalone, base);
    await appPage.locator('[data-pwa-installed="true"]').waitFor();
    await openLibraryFromNavigation(appPage);
    await appPage.clock.fastForward(31_000);
    assert.equal(await appPage.locator('.pwa-install-dialog').isVisible(), false);
    assert.equal(await appPage.getByRole('button', { name: 'نصب', exact: true }).count(), 0);
    console.log('PASS standalone launch suppresses installation promotion');

    const blockedStorage = await newContext();
    await blockedStorage.addInitScript(() => Object.defineProperty(window, 'localStorage', {
      configurable: true, get() { throw new DOMException('Storage denied', 'SecurityError'); },
    }));
    const storagePage = await preparePage(blockedStorage, base, '/library');
    await openHamrahFromNavigation(storagePage);
    await storagePage.clock.fastForward(30_000);
    await storagePage.locator('.pwa-install-dialog').waitFor({ state: 'visible' });
    await storagePage.keyboard.press('Escape');
    assert.equal(await storagePage.evaluate(key => sessionStorage.getItem(key), seenKey), '1');
    const previousTheme = await storagePage.locator('html').getAttribute('data-theme');
    await storagePage.getByRole('button', { name: /تغییر به حالت (روشن|تاریک)/ }).click();
    assert.equal(await storagePage.locator('html').getAttribute('data-theme'), previousTheme === 'dark' ? 'light' : 'dark');
    await storagePage.reload();
    await storagePage.locator('[data-pwa-ready="true"]').waitFor();
    await storagePage.clock.fastForward(31_000);
    assert.equal(await storagePage.locator('.pwa-install-dialog').isVisible(), false);
    console.log('PASS denied localStorage falls back without repeated prompts or broken guide');
    await testConsentPriority(newContext, base, (context, close) => contextCleanups.set(context, close));
    assert.deepEqual(errors, [], 'PWA flows must not raise browser runtime errors.');
  } catch (error) {
    const pages = contexts.flatMap(context => context.pages());
    const diagnostics = await Promise.all(pages.map(async page => {
      try {
        return {
          url: page.url(),
          title: await page.title(),
          body: (await page.locator('body').innerText({ timeout: 2000 })).slice(0, 900),
          pwaReady: await page.locator('[data-pwa-ready]').getAttribute('data-pwa-ready', { timeout: 2000 }).catch(() => null),
        };
      } catch (diagnosticError) {
        return { url: page.url(), diagnosticError: diagnosticError.message };
      }
    }));
    console.error('PWA regression diagnostics', JSON.stringify({ errors, pages: diagnostics }));
    throw error;
  } finally {
    await Promise.all(contexts.map(context => contextCleanups.has(context) ? contextCleanups.get(context)() : context.close()));
  }
}

module.exports = { testPwaInstall };
