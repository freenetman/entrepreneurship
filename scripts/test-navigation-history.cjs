const assert = require('node:assert/strict');

async function waitForAnchor(page, id) {
  await page.waitForFunction(anchor => {
    const element = document.getElementById(anchor);
    if (!element) return false;
    const rect = element.getBoundingClientRect();
    const header = document.querySelector('.site-header')?.getBoundingClientRect();
    const top = Math.max(0, header?.bottom ?? 0);
    return rect.top < innerHeight - 24 && rect.bottom > top + 8;
  }, id);
}

async function testNavigationHistory(browser, base) {
  for (const viewport of [{ width: 390, height: 844 }, { width: 1280, height: 800 }]) {
    const context = await browser.newContext({ viewport, serviceWorkers: 'block' });
    await context.addInitScript(() => {
      localStorage.setItem('entrepreneurship:install-prompt-seen:v1', '1');
      localStorage.setItem('entrepreneurship:learning-data-notice:hidden:v1', '1');
    });
    try {
      const page = await context.newPage();
      await page.goto(base + '/hamrah#offline');
      assert.equal(await page.locator('html').getAttribute('data-scroll-behavior'), 'smooth',
        'Next.js must suppress smooth scrolling during route/history transitions');
      const start = page.getByRole('link', { name: 'شروع یادگیری (با یا بدون نصب)', exact: true });
      await start.waitFor();
      await page.locator('[data-pwa-ready="true"]').waitFor();
      await page.locator('[data-offline-state]:not([data-offline-state="checking"])').waitFor();
      await page.evaluate(() => document.fonts.ready.then(() => undefined));
      assert.equal(await start.getAttribute('href'), '/#learning-path');
      await start.evaluate(element => element.scrollIntoView({ block: 'center', behavior: 'instant' }));
      // Capture the actual departing viewport in the click event. The initial
      // fragment scroll and Playwright's actionability scroll can move the page
      // between scrollIntoView and the trusted click. Sampling earlier tests a
      // position the user did not leave from, rather than history restoration.
      // Keep this independent of the app's custom history state.
      await start.evaluate(element => {
        element.addEventListener('click', () => {
          sessionStorage.setItem('test:hamrah-departure', JSON.stringify({
            top: element.getBoundingClientRect().top,
            y: scrollY,
          }));
        }, { capture: true, once: true });
      });
      const previousLength = await page.evaluate(() => history.length);
      await start.click();
      await page.waitForURL(url => url.pathname === '/' && url.hash === '#learning-path');
      const departure = await page.evaluate(() => {
        const value = sessionStorage.getItem('test:hamrah-departure');
        sessionStorage.removeItem('test:hamrah-departure');
        return value ? JSON.parse(value) : null;
      });
      assert.ok(departure && Number.isFinite(departure.top) && Number.isFinite(departure.y),
        'The trusted click must capture the departing link position');
      const { top: previousTop, y: previousY } = departure;
      await waitForAnchor(page, 'learning-path');
      // The narrow layout puts the curriculum below the hero.
      if (viewport.width < 600) {
        await page.waitForFunction(() => scrollY > 0 &&
          document.getElementById('learning-path')?.getBoundingClientRect().top < innerHeight / 2);
      }
      assert.equal(await page.evaluate(() => history.length), previousLength + 1,
        'A cross-page fragment link must create exactly one history entry');
      await page.goBack();
      await page.waitForURL(url => url.pathname === '/hamrah' && url.hash === '#offline');
      await start.waitFor();
      await page.locator('[data-pwa-ready="true"]').waitFor();
      await page.locator('[data-offline-state]:not([data-offline-state="checking"])').waitFor();
      try {
        await page.waitForFunction(({ top, y }) => {
          const link = document.querySelector('#offline a[href="/#learning-path"]');
          if (!link) return false;
          const rect = link.getBoundingClientRect();
          const maxY = Math.max(0, document.scrollingElement.scrollHeight - innerHeight);
          // Restore the clicked link, not a stale absolute document coordinate.
          // If the document shrank, the best possible position is clamped.
          const expected = Math.max(0, Math.min(maxY, scrollY + rect.top - top));
          const layoutShift = Math.abs((scrollY + rect.top) - (y + top));
          return scrollY > 0 && rect.top >= 0 && rect.bottom <= innerHeight &&
            Math.abs(scrollY - expected) <= 100 &&
            (layoutShift > 50 || Math.abs(scrollY - Math.min(y, maxY)) <= 150);
        }, { top: previousTop, y: previousY });
      } catch (error) {
        console.error('Hamrah return scroll diagnostic', viewport, { previousTop, previousY }, await page.evaluate(() => {
          const link = document.querySelector('#offline a[href="/#learning-path"]');
          const rect = link?.getBoundingClientRect();
          return { url: location.pathname + location.hash, scrollY, innerHeight,
            maxY: document.scrollingElement.scrollHeight - innerHeight,
            linkTop: rect?.top, linkBottom: rect?.bottom,
            historyKeys: Object.keys(history.state || {}),
            savedPosition: history.state?.iranKarafarinReturnPosition,
            offlineState: document.querySelector('[data-offline-state]')?.getAttribute('data-offline-state') };
        }));
        throw error;
      }
      await page.goForward();
      await page.waitForURL(url => url.pathname === '/' && url.hash === '#learning-path');
      await waitForAnchor(page, 'learning-path');

      const station = page.locator('#discover');
      await station.locator('summary').click();
      await station.locator('a[href="/course/chapter-01"]').click();
      await page.waitForURL(url => url.pathname === '/course/chapter-01');
      await page.locator('.chapter-reader[data-reading-ready="true"]').waitFor();
      const next = page.locator('.reader-dock').getByRole('button', { name: 'بخش بعدی', exact: true });
      const firstUrl = page.url();
      await next.click();
      await page.waitForURL(url => url.pathname === '/course/chapter-01' && url.href !== firstUrl && Boolean(url.hash));
      const nextUrl = page.url();
      await page.locator('.chapter-route-context a').click();
      await page.waitForURL(url => url.pathname === '/' && url.hash === '#discover');
      await page.waitForFunction(() => document.getElementById('discover')?.open === true);
      await waitForAnchor(page, 'discover');
      await page.goBack();
      await page.waitForURL(nextUrl);
      await page.locator('.chapter-reader[data-reading-ready="true"]').waitFor();
      await page.goBack();
      await page.waitForURL(firstUrl);
      await page.goForward();
      await page.waitForURL(nextUrl);
      await page.goForward();
      await page.waitForURL(url => url.pathname === '/' && url.hash === '#discover');
      await page.waitForFunction(() => document.getElementById('discover')?.open === true);

      // Other static cross-route anchors use the same site-wide scroll policy.
      await page.goto(base + '/about');
      await page.locator('.about-step-link[href="/#learning-path"]').click();
      await page.waitForURL(url => url.pathname === '/' && url.hash === '#learning-path');
      await waitForAnchor(page, 'learning-path');
      await page.goBack();
      await page.waitForURL(url => url.pathname === '/about');

      // Library tabs and Hamrah's own fragment links have separate state.
      await page.goto(base + '/hamrah');
      await page.locator('[data-pwa-ready="true"]').waitFor();
      await page.locator('[data-offline-state]:not([data-offline-state="checking"])').waitFor();
      await page.evaluate(() => { window.__hamrahNavigationToken = 'disclosure-history'; });
      const personalIndex = page.locator('.hamrah-index').getByRole('link', { name: 'انتخاب همراه', exact: true });
      await personalIndex.click();
      await page.waitForURL(url => url.pathname === '/hamrah' && url.hash === '#personal');
      await waitForAnchor(page, 'personal');
      assert.equal(await page.evaluate(() => window.__hamrahNavigationToken), 'disclosure-history',
        'The in-page section link must preserve the current document');
      // The library remains in the shared guide, not the self-study card.
      const companionHelp = page.locator('#hamrah-setup-help');
      await companionHelp.locator('summary').click();
      await companionHelp.locator('a[href="/library#downloads"]').click();
      await page.waitForURL(url => url.pathname === '/library' && url.hash === '#downloads');
      await page.locator('#downloads a[href="/downloads/hamrah-personal.zip"]').waitFor();
      await page.goBack();
      await page.waitForURL(url => url.pathname === '/hamrah' && url.hash === '#personal');
      const returnLink = companionHelp.locator('a[href="/library#downloads"]');
      try {
        await returnLink.waitFor({ state: 'visible' });
      } catch (error) {
        console.error('Hamrah disclosure return diagnostic', viewport, await page.evaluate(() => ({
          path: location.pathname + location.hash,
          documentToken: window.__hamrahNavigationToken,
          historyKeys: Object.keys(history.state || {}),
          savedPosition: history.state?.iranKarafarinReturnPosition,
          detailsOpen: document.querySelector('#hamrah-setup-help')?.open,
          scrollY,
        })));
        throw error;
      }
      assert.equal(await page.evaluate(() => window.__hamrahNavigationToken), 'disclosure-history',
        'Returning to Hamrah must not force a new document');
      try {
        await page.waitForFunction(() => {
          const link = document.querySelector('#hamrah-setup-help a[href="/library#downloads"]');
          const rect = link?.getBoundingClientRect();
          return rect && rect.top >= 0 && rect.bottom <= innerHeight;
        });
      } catch (error) {
        console.error('Hamrah FAQ scroll diagnostic', viewport, await page.evaluate(() => {
          const rect = document.querySelector('#hamrah-setup-help a[href="/library#downloads"]')?.getBoundingClientRect();
          return { scrollY, innerHeight, linkTop: rect?.top, linkBottom: rect?.bottom,
            savedPosition: history.state?.iranKarafarinReturnPosition,
            detailsOpen: document.querySelector('#hamrah-setup-help')?.open };
        }));
        throw error;
      }
      await page.goForward();
      await page.waitForURL(url => url.pathname === '/library' && url.hash === '#downloads');
      await page.locator('#downloads a[href="/downloads/hamrah-personal.zip"]').waitFor();
      console.log('PASS navigation history at ' + viewport.width + 'px');
    } finally {
      await context.close();
    }
  }
  console.log('PASS mobile/desktop Hamrah, home curriculum, chapter history, About and library fragment navigation');
}

module.exports = { testNavigationHistory };
