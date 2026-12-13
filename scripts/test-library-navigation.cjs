const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const glossary = require('../content/glossary.json');
const references = require('../content/references.json');

const tabs = [
  ['glossary', 'واژه‌نامه'], ['guides', 'راهنما و پیوست'],
  ['references', 'منابع'], ['downloads', 'دانلود'],
];

async function testLibraryNavigation(browser, base, screenshotDir) {
  const context = await browser.newContext({ viewport: { width: 1440, height: 1000 } });
  await context.addInitScript(() => localStorage.setItem('entrepreneurship:install-prompt-seen:v1', '1'));
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  const tab = id => page.locator('#library-tab-' + id);
  const ready = () => page.locator('[data-library-tabs][data-enhanced="true"]').waitFor();

  async function selected(id) {
    await page.waitForFunction(id => {
      const active = document.querySelector('#library-tab-' + id);
      const panels = [...document.querySelectorAll('.library-panel')];
      return active?.getAttribute('aria-selected') === 'true' &&
        panels.filter(panel => !panel.hidden).length === 1 &&
        document.getElementById(active.getAttribute('aria-controls'))?.hidden === false;
    }, id);
    assert.equal(await page.getByRole('tabpanel').count(), 1, 'Only the selected library section may be exposed');
    assert.equal(await page.locator('.library-tab-list [tabindex="0"]').count(), 1, 'Tabs must have one keyboard entry point');
    assert.equal(await page.evaluate(() => Boolean(document.activeElement?.closest('.library-panel[hidden]'))), false);
  }

  async function visit(suffix = '') {
    await page.goto(base + '/library' + suffix);
    await ready();
  }

  try {
    await visit();
    await selected('glossary');
    assert.deepEqual(await page.getByRole('tab').allTextContents(), tabs.map(([, label]) => label));
    assert.equal(await page.locator('#glossary dd').count(), glossary.length);
    assert.equal(await page.getByRole('group', { name: 'فیلتر حروف الفبا', exact: true }).count(), 0, 'Glossary discovery must use text search without an alphabet filter');
    assert.equal(await page.locator('#references [data-reference-id]').count(), references.length);
    assert.equal(await page.locator('[data-page-title] svg').count(), 1);
    assert.equal(await page.getByRole('link', { name: 'مطالعه‌ی آنلاین دوره', exact: true }).count(), 0);
    assert.equal(await page.getByRole('link', { name: 'دفتر تمرین آنلاین', exact: true }).count(), 0);
    assert.equal(await page.locator('.library-jump-nav, .library-collection').count(), 0);

    // Arrow keys follow the RTL visual order, including wrapping and edge keys.
    await tab('glossary').focus();
    await page.keyboard.press('ArrowLeft');
    await selected('guides');
    assert.equal(await tab('guides').evaluate(element => element === document.activeElement), true);
    await page.keyboard.press('ArrowRight');
    await selected('glossary');
    await page.keyboard.press('ArrowRight');
    await selected('downloads');
    await page.keyboard.press('Home');
    await selected('glossary');
    await page.keyboard.press('End');
    await selected('downloads');
    await page.keyboard.press('Tab');
    assert.equal(await page.locator('#downloads').evaluate(element => element === document.activeElement), true);
    await page.keyboard.press('Tab');
    assert.equal(await page.evaluate(() => document.activeElement?.getAttribute('href')), '/downloads/book.pdf', 'Hidden glossary controls must not remain in the tab order');

    // History can hide the currently focused control before an effect can see it.
    await page.locator('#downloads a[href="/downloads/hamrah-personal.zip"]').focus();
    await page.goBack();
    await selected('glossary');
    await page.waitForFunction(() => document.activeElement?.id === 'library-tab-glossary');
    assert.equal(await tab('glossary').evaluate(element => element === document.activeElement), true, 'Back must restore focus from the outgoing Downloads panel to the Glossary tab');
    await page.getByRole('searchbox', { name: 'جستجو در واژه‌نامه', exact: true }).focus();
    await page.goForward();
    await selected('downloads');
    await page.waitForFunction(() => document.activeElement?.id === 'library-tab-downloads');
    assert.equal(await tab('downloads').evaluate(element => element === document.activeElement), true, 'Forward must restore focus from the outgoing Glossary panel to the Downloads tab');

    await tab('references').click();
    await selected('references');
    await tab('guides').click();
    await selected('guides');
    await page.goBack();
    await selected('references');
    await page.goForward();
    await selected('guides');
    await page.reload();
    await ready();
    await selected('guides');

    for (const [fragment, id] of [['#downloads', 'downloads'], ['#references', 'references'], ['#guides', 'guides'], ['#glossary', 'glossary']]) {
      await visit(fragment);
      await selected(id);
    }
    const lateTerm = glossary.at(-1).term;
    await visit('?term=' + encodeURIComponent(lateTerm));
    await selected('glossary');
    const search = page.getByRole('searchbox', { name: 'جستجو در واژه‌نامه', exact: true });
    await page.waitForFunction(term => document.querySelector('#glossary input[type="search"]')?.value === term, lateTerm);
    await page.locator('#glossary dt').filter({ hasText: lateTerm }).first().waitFor();
    const termAnchor = await page.locator('#glossary dt').filter({ hasText: lateTerm }).first().locator('a').first().getAttribute('href');
    await tab('downloads').click();
    await selected('downloads');
    assert.equal(new URL(page.url()).searchParams.get('term'), lateTerm);
    await page.reload();
    await ready();
    await selected('downloads');
    assert.equal(await page.locator('#downloads a[download]').count(), 3);
    assert.equal(await page.locator('#downloads a[href="/hamrah#advanced-request"]').count(), 1);
    assert.equal(await page.locator('#downloads a[href="/downloads/hamrah-advanced.zip"]').count(), 0);
    assert.equal(await page.locator('#downloads a[href="/downloads/hamrah-personal.zip"]').isVisible(), true);
    await tab('glossary').click();
    await selected('glossary');
    assert.equal(await search.inputValue(), lateTerm, 'Switching sections must preserve the glossary search');
    await visit(termAnchor);
    await selected('glossary');
    assert.equal(await page.locator('#glossary dd').count(), glossary.length);
    assert.equal(await page.locator('#glossary dt').filter({ hasText: lateTerm }).first().isVisible(), true);

    // Review every section at narrow, medium and wide widths in both themes.
    if (screenshotDir) fs.mkdirSync(screenshotDir, { recursive: true });
    for (const theme of ['light', 'dark']) {
      for (const width of [320, 390, 768, 1440]) {
        await page.setViewportSize({ width, height: 1000 });
        await page.evaluate(async theme => {
          document.documentElement.setAttribute('data-theme', theme);
          await document.fonts.ready;
        }, theme);
        for (const [id] of tabs) {
          await tab(id).click();
          await selected(id);
          await page.evaluate(() => scrollTo({ top: 0, behavior: 'instant' }));
          assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), true, `Library ${id} overflows at ${width}px in ${theme}`);
          for (const link of await page.getByRole('tab').all()) {
            const rect = await link.boundingBox();
            assert.ok(rect && rect.width >= 44 && rect.height >= 44, 'Library tabs need usable touch targets');
          }
          if (screenshotDir && (width === 390 || width === 1440)) {
            await page.screenshot({ path: path.join(screenshotDir, `library-${id}-${width}-${theme}.png`) });
          }
        }
      }
    }
    assert.deepEqual(errors, []);
    console.log('PASS library tabs, RTL keyboard, history, deep links, search retention, download/companion controls and responsive themes');
  } catch (error) {
    if (screenshotDir) {
      fs.mkdirSync(screenshotDir, { recursive: true });
      await page.screenshot({ path: path.join(screenshotDir, 'library-navigation-failure.png'), fullPage: true });
      fs.writeFileSync(path.join(screenshotDir, 'library-navigation-failure.html'), await page.content());
    }
    throw error;
  } finally {
    await context.close();
  }

  const noJsContext = await browser.newContext({ javaScriptEnabled: false });
  const noJsPage = await noJsContext.newPage();
  try {
    await noJsPage.goto(base + '/library');
    assert.equal(await noJsPage.locator('#glossary dd').count(), glossary.length, 'The complete dictionary must be in server HTML');
    assert.equal(await noJsPage.locator('#references [data-reference-id]').count(), references.length);
    assert.equal(await noJsPage.locator('.library-panel[hidden]').count(), 0, 'No-JavaScript readers must retain every section');
    assert.equal(await noJsPage.evaluate(() => getComputedStyle(document.documentElement).scrollBehavior), 'auto', 'Library section jumps must not leave the long fallback page moving between clicks');
    await noJsPage.locator('.library-tab-list a[href="#downloads"]').click();
    await noJsPage.waitForURL(url => url.hash === '#downloads');
    assert.equal(await noJsPage.locator('#downloads a[download]').first().isVisible(), true);
    await noJsPage.locator('.library-tab-list a[href="#guides"]').click();
    await noJsPage.waitForURL(url => url.hash === '#guides');
    const guide = noJsPage.locator('#guides .guide-section').first();
    await guide.locator(':scope > summary').click();
    assert.equal(await guide.getAttribute('open'), '');
    console.log('PASS complete server-rendered library and native no-JavaScript navigation');
  } finally {
    await noJsContext.close();
  }
}

module.exports = { testLibraryNavigation };
