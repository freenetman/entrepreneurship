const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

async function testMemorialAndDownloads(browser, base, screenshotDir) {
  const context = await browser.newContext();
  await context.addInitScript(() => localStorage.setItem('entrepreneurship:install-prompt-seen:v1', '1'));
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  try {
    // Seed a previous release's runtime cache before any page registers the worker.
    await page.goto(`${base}/favicon.svg`);
    await page.evaluate(async () => {
      const cache = await caches.open('legacy-download-migration-fixture');
      await cache.put('/downloads/book.docx', new Response('retired book'));
      await cache.put('/downloads/workbook.docx?download=1', new Response('retired workbook'));
      await cache.put('/unrelated-learning-fixture', new Response('keep learning data'));
    });
    await page.goto(`${base}/library`);
    await page.evaluate(() => navigator.serviceWorker.ready);
    await page.waitForFunction(() => navigator.serviceWorker.controller?.state === 'activated');
    await page.waitForFunction(async () => {
      const cache = await caches.open('legacy-download-migration-fixture');
      return !(await cache.match('/downloads/book.docx')) && !(await cache.match('/downloads/workbook.docx?download=1'));
    });
    assert.equal(await page.evaluate(async () => (await (await caches.open('legacy-download-migration-fixture')).match('/unrelated-learning-fixture'))?.text()), 'keep learning data');
    assert.equal(await page.locator('a[href$=".docx"], a[href*="/source-materials/"], a[href*="KOSGEB"]').count(), 0);
    await page.getByRole('heading', { name: 'نسخه‌ی PDF به‌زودی در دسترس خواهد بود' }).waitFor();

    for (const pathname of [
      '/downloads/book.docx',
      '/downloads/workbook.docx',
      '/source-materials/kosgeb/KOSGEB_Girisimcilik_Ders_Kitabi_2020.pdf',
      '/source-materials/kosgeb/KOSGEB_Ileri_Girisimcilik_El_Kitabi.pdf',
    ]) {
      // APIRequest bypasses the worker, proving these files are not served by Next.
      assert.equal((await context.request.get(`${base}${pathname}`)).status(), 404, `${pathname} must not be public`);
    }
    assert.equal(await page.evaluate(async () => (await fetch('/downloads/book.docx')).status), 410);
    await context.setOffline(true);
    assert.equal(await page.evaluate(async () => (await fetch('/downloads/workbook.docx?download=1')).status), 410);
    await context.setOffline(false);
    console.log('PASS retired Word downloads removed online/offline, targeted cache migration and source PDFs inaccessible');

    if (screenshotDir) fs.mkdirSync(screenshotDir, { recursive: true });
    for (const { width, theme } of [{ width: 320, theme: 'light' }, { width: 390, theme: 'dark' }, { width: 1440, theme: 'light' }]) {
      await page.setViewportSize({ width, height: 900 });
      await page.goto(`${base}/memorial`);
      await page.evaluate(async theme => {
        document.documentElement.setAttribute('data-theme', theme);
        await document.fonts.ready;
      }, theme);
      const flags = page.locator('main img[src="/images/iran-lion-sun.svg"]');
      assert.equal(await flags.count(), 1);
      assert.equal(await flags.getAttribute('alt'), '');
      assert.equal(await flags.getAttribute('aria-hidden'), 'true');
      await page.waitForFunction(() => Array.from(document.querySelectorAll('main img')).every(img => img.complete && img.naturalWidth > 0));
      const layout = await page.evaluate(() => ({
        overflow: document.documentElement.scrollWidth > innerWidth + 1,
        paragraphs: Array.from(document.querySelectorAll('main article p')).filter(p => p.textContent.length > 140).map(p => ({ align: getComputedStyle(p).textAlign, last: getComputedStyle(p).textAlignLast })),
        flags: Array.from(document.querySelectorAll('main img')).map(img => img.getBoundingClientRect().width),
      }));
      assert.equal(layout.overflow, false, `Memorial overflow at ${width}px`);
      assert.ok(layout.paragraphs.length >= 4);
      assert.ok(layout.paragraphs.every(p => p.align === 'justify' && p.last === 'center'));
      assert.deepEqual(layout.flags, [width < 640 ? 42 : 49]);
      if (screenshotDir) await page.screenshot({ path: path.join(screenshotDir, `memorial-${width}-${theme}.png`), fullPage: true });
    }
    assert.deepEqual(errors, []);
    console.log('PASS memorial flags, centered justification and responsive layout');
  } finally {
    await context.close();
  }
}

module.exports = { testMemorialAndDownloads };
