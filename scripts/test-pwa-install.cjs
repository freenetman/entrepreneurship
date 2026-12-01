const assert = require('node:assert/strict');

const seenKey = 'entrepreneurship:install-prompt-seen:v1';

async function preparePage(context, base, path = '/my-learning') {
  const page = await context.newPage();
  await page.clock.install();
  await page.goto(base + path);
  if (path === '/my-learning') await page.locator('[data-pwa-ready="true"]').waitFor();
  else await page.waitForLoadState('networkidle');
  return page;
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
    await page.clock.fastForward(5500);
    await suggestion.waitFor({ state: 'visible' });
    assert.equal(await page.evaluate(key => localStorage.getItem(key), seenKey), '1');
    await page.keyboard.press('Shift+Tab');
    assert.equal(await page.evaluate(() => document.activeElement?.getAttribute('href')), '/my-learning#app-and-data');
    await page.keyboard.press('Tab');
    assert.equal(await page.evaluate(() => document.activeElement?.getAttribute('aria-label')), 'بستن پیشنهاد نصب');
    await page.keyboard.press('Escape');
    await suggestion.waitFor({ state: 'hidden' });
    await page.reload();
    await page.locator('[data-pwa-ready="true"]').waitFor();
    await page.clock.fastForward(5500);
    assert.equal(await suggestion.isVisible(), false, 'The suggestion must not return after reload.');

    page.once('dialog', dialog => dialog.accept());
    await Promise.all([
      page.waitForEvent('load'),
      page.getByRole('button', { name: 'پاک کردن همه داده‌ها', exact: true }).click(),
    ]);
    await page.locator('[data-pwa-ready="true"]').waitFor();
    await page.clock.fastForward(5500);
    assert.equal(await suggestion.isVisible(), false, 'Learning-data reset must preserve the install preference.');
    assert.equal(await page.evaluate(key => localStorage.getItem(key), seenKey), '1');
    console.log('PASS install suggestion appears once and survives reload/data reset');

    await installCandidate(page);
    assert.equal(await page.evaluate(() => window.__pwaDefaultPrevented), true);
    await page.getByRole('button', { name: 'نصب وب‌اپ', exact: true }).click();
    assert.equal(await page.evaluate(() => window.__pwaPromptCalls), 1);
    assert.equal(await page.getByRole('button', { name: 'نصب وب‌اپ', exact: true }).count(), 0);
    await page.evaluate(() => window.__resolvePwaChoice({ outcome: 'dismissed', platform: '' }));
    await page.getByRole('status').filter({ hasText: 'نصب انجام نشد' }).waitFor();
    assert.equal(await page.locator('[data-pwa-installed]').getAttribute('data-pwa-installed'), 'false');
    await page.clock.fastForward(6000);
    assert.equal(await suggestion.isVisible(), false, 'Rejecting native installation must not trigger another suggestion.');

    await installCandidate(page, 'error');
    await page.getByRole('button', { name: 'نصب وب‌اپ', exact: true }).click();
    await page.getByRole('status').filter({ hasText: 'پنجرهٔ نصب باز نشد' }).waitFor();
    assert.equal(await page.evaluate(() => window.__pwaPromptCalls), 1);

    await installCandidate(page);
    await page.getByRole('button', { name: 'نصب وب‌اپ', exact: true }).click();
    await page.evaluate(() => window.__resolvePwaChoice({ outcome: 'accepted', platform: 'web' }));
    await page.getByRole('status').filter({ hasText: 'درخواست نصب تأیید شد' }).waitFor();
    assert.equal(await page.locator('[data-pwa-installed]').getAttribute('data-pwa-installed'), 'false', 'Acceptance alone must not fabricate confirmed installation.');
    await page.evaluate(() => window.dispatchEvent(new Event('appinstalled')));
    await page.locator('[data-pwa-installed="true"]').waitFor();
    await page.getByRole('status').filter({ hasText: 'وب‌اپ نصب شد' }).waitFor();
    await installCandidate(page);
    assert.equal(await page.getByRole('button', { name: 'نصب وب‌اپ', exact: true }).count(), 0);
    console.log('PASS native prompt is consumed once, handles refusal/error, and confirms installation by event');

    const ios = await newContext({
      viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true,
      userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 26_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.0 Mobile/15E148 Safari/604.1',
    });
    // Chromium under test is only emulating the iOS flow, not claiming Safari installation.
    const iosPage = await preparePage(ios, base, '/memorial');
    await iosPage.clock.fastForward(6000);
    assert.equal(await iosPage.locator('.pwa-install-dialog').isVisible(), false);
    assert.equal(await iosPage.evaluate(key => localStorage.getItem(key), seenKey), null, 'Memorial must not consume the one-time suggestion.');
    await iosPage.goto(base + '/my-learning');
    await iosPage.locator('[data-pwa-ready="true"]').waitFor();
    await iosPage.clock.fastForward(5500);
    await iosPage.locator('.pwa-install-dialog').waitFor({ state: 'visible' });
    await iosPage.locator('.pwa-install-dialog').getByRole('button', { name: 'راهنمای نصب', exact: true }).click();
    await iosPage.locator('.pwa-install-dialog').getByRole('heading', { name: 'نصب روی آیفون و آیپد', exact: true }).waitFor();
    assert.ok((await iosPage.locator('.pwa-install-dialog').innerText()).includes('Open as Web App'));
    await iosPage.keyboard.press('Escape');
    const helpButton = iosPage.getByRole('button', { name: 'راهنمای نصب و آفلاین', exact: true });
    assert.equal(await helpButton.getAttribute('aria-expanded'), 'false');
    await helpButton.click();
    await iosPage.locator('#pwa-card-guide').getByRole('heading', { name: 'قبل از قطع اینترنت', exact: true }).waitFor();
    const guideText = await iosPage.locator('#pwa-card-guide').innerText();
    assert.ok(guideText.includes('آماده‌سازی همهٔ بخش‌ها برای آفلاین'));
    assert.ok(guideText.includes('نصب برنامه اختیاری است و به‌تنهایی محتوا را دانلود نمی‌کند'));
    assert.ok(guideText.includes('همگام‌سازی ابری ندارند'));
    assert.equal(await iosPage.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), true);
    console.log('PASS memorial stays quiet and iOS fallback explains installation, offline limits and backup');

    const standalone = await newContext();
    await standalone.addInitScript(() => Object.defineProperty(navigator, 'standalone', { configurable: true, value: true }));
    const appPage = await preparePage(standalone, base);
    await appPage.locator('[data-pwa-installed="true"]').waitFor();
    await appPage.clock.fastForward(6000);
    assert.equal(await appPage.locator('.pwa-install-dialog').isVisible(), false);
    assert.equal(await appPage.getByRole('button', { name: 'نصب وب‌اپ', exact: true }).count(), 0);
    console.log('PASS standalone launch suppresses installation promotion');

    const blockedStorage = await newContext();
    await blockedStorage.addInitScript(() => Object.defineProperty(window, 'localStorage', {
      configurable: true, get() { throw new DOMException('Storage denied', 'SecurityError'); },
    }));
    const storagePage = await preparePage(blockedStorage, base);
    await storagePage.clock.fastForward(5500);
    await storagePage.locator('.pwa-install-dialog').waitFor({ state: 'visible' });
    await storagePage.keyboard.press('Escape');
    assert.equal(await storagePage.evaluate(key => sessionStorage.getItem(key), seenKey), '1');
    const previousTheme = await storagePage.locator('html').getAttribute('data-theme');
    await storagePage.getByRole('button', { name: /تغییر به حالت (روشن|تاریک)/ }).click();
    assert.equal(await storagePage.locator('html').getAttribute('data-theme'), previousTheme === 'dark' ? 'light' : 'dark');
    await storagePage.reload();
    await storagePage.locator('[data-pwa-ready="true"]').waitFor();
    await storagePage.clock.fastForward(5500);
    assert.equal(await storagePage.locator('.pwa-install-dialog').isVisible(), false);
    console.log('PASS denied localStorage falls back without repeated prompts or broken guide');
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
    await Promise.all(contexts.map(context => context.close()));
  }
}

module.exports = { testPwaInstall };
