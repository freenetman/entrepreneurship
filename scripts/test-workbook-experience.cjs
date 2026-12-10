const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const worksheet = require('../content/worksheets/W-03-10.json');

/** Exercise the real persisted worksheet, with the same DOM across screen sizes. */
async function testWorkbookExperience(page, base, screenshotDir) {
  const origin = base.replace(/\/$/, '');
  const worksheetUrl = `${origin}/workbook/${worksheet.id}`;
  const cellSelector = ':is(input, textarea)';
  const fields = () => page.locator('.worksheet-page table');
  const firstRows = () => fields().first().locator('tbody tr');
  const saved = () => page.getByText('ذخیره شد ✓', { exact: true }).waitFor();
  const waitForm = () => fields().first().locator(cellSelector).first().waitFor();
  if (screenshotDir) fs.mkdirSync(screenshotDir, { recursive: true });

  async function snapshot(name) {
    if (!screenshotDir) return;
    await page.evaluate(async () => { await document.fonts.ready; });
    await page.screenshot({ path: path.join(screenshotDir, `${name}.png`), fullPage: false });
  }

  async function assertNoOverflow(label) {
    await page.evaluate(async () => { await document.fonts.ready; });
    const layout = await page.evaluate(() => ({
      viewport: innerWidth,
      page: document.documentElement.scrollWidth,
      tables: [...document.querySelectorAll('.worksheet-page table')].map((table) => ({
        width: table.getBoundingClientRect().width,
        client: table.clientWidth,
        scroll: table.scrollWidth,
      })),
    }));
    assert.ok(layout.page <= layout.viewport + 1, `${label}: page overflows ${JSON.stringify(layout)}`);
    for (const table of layout.tables) {
      assert.ok(table.width <= layout.viewport, `${label}: table extends outside viewport`);
      assert.ok(table.scroll <= table.client + 1, `${label}: form requires horizontal scrolling`);
    }
  }

  async function assertMobileInputs() {
    const inputs = await page.locator('.worksheet-page table').locator(cellSelector).evaluateAll((elements) => elements.map((element) => ({
      id: element.id,
      label: element.getAttribute('aria-label') || [...element.labels ?? []].map((label) => label.textContent).join(' '),
      font: parseFloat(getComputedStyle(element).fontSize),
      width: element.getBoundingClientRect().width,
      height: element.getBoundingClientRect().height,
    })));
    assert.ok(inputs.length > 0);
    assert.equal(new Set(inputs.map((input) => input.id)).size, inputs.length, 'Each cell needs its own ID across all tables');
    for (const input of inputs) {
      assert.ok(input.id && input.label?.trim(), 'Each cell must have an accessible label');
      assert.ok(input.font >= 16, `Mobile input font is too small: ${JSON.stringify(input)}`);
      assert.ok(input.width >= 160 && input.height >= 44, `Mobile input is cramped: ${JSON.stringify(input)}`);
    }
    for (const button of await page.getByRole('button', { name: /افزودن ردیف|حذف ردیف/ }).all()) {
      const bounds = await button.boundingBox();
      assert.ok(bounds && bounds.width >= 44 && bounds.height >= 44, 'Row controls must be usable touch targets');
    }
  }

  try {
    const textContext = await page.context().browser().newContext({ javaScriptEnabled: false, viewport: { width: 390, height: 844 } });
    try {
      const textPage = await textContext.newPage();
      await textPage.goto(worksheetUrl);
      const prompts = textPage.locator('[data-worksheet-prompts]');
      await prompts.waitFor();
      assert.equal(await prompts.locator('table').count(), worksheet.fields.length, 'All source tables must be available without JavaScript');
      assert.equal(await prompts.locator('input, textarea, button').count(), 0, 'A static worksheet must not offer controls that cannot save answers');
      for (const [index, field] of worksheet.fields.entries()) {
        const table = prompts.locator('table').nth(index);
        assert.deepEqual(await table.locator('th').allTextContents(), field.columns.map((column) => column.label));
        const sourceText = await table.innerText();
        for (const row of field.initialRows) {
          for (const cell of Object.values(row).filter(Boolean)) assert.ok(sourceText.includes(String(cell)), `Source prompt ${cell} must be readable without JavaScript`);
        }
      }
      const widths = await textPage.evaluate(() => ({ viewport: innerWidth, document: document.documentElement.scrollWidth }));
      assert.ok(widths.document <= widths.viewport + 1, 'The static worksheet must fit a mobile viewport');
    } finally {
      await textContext.close();
    }
    console.log('PASS server-rendered worksheet questions, headings and source prompts without JavaScript');

    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto(worksheetUrl);
    await waitForm();
    assert.equal(await fields().count(), worksheet.fields.length, 'All worksheet sections must remain available');

    for (const viewport of [{ width: 320, height: 740 }, { width: 360, height: 800 }, { width: 390, height: 844 }, { width: 1440, height: 1000 }]) {
      await page.setViewportSize(viewport);
      await assertNoOverflow(`${viewport.width}px multi-table worksheet`);
      assert.doesNotMatch(await page.locator('.worksheet-page').innerText(), /\bW-?\d{2}-\d{2}\b/, 'Visible worksheet names must use ordinary exercise labels');
      assert.equal(await fields().count(), worksheet.fields.length, 'Responsive layout must not duplicate tables');
      for (let index = 0; index < worksheet.fields.length; index++) {
        const field = worksheet.fields[index];
        assert.equal(await fields().nth(index).locator(cellSelector).count(), field.initialRows.length * field.columns.length, 'Each source cell must have exactly one editable control');
      }
      if (viewport.width < 600) await assertMobileInputs();
      if (viewport.width === 390 || viewport.width === 1440) {
        await fields().first().scrollIntoViewIfNeeded();
        await snapshot(`workbook-form-${viewport.width}`);
      }
    }
    console.log('PASS workbook forms at 320/360/390/1440px, legible controls and a single labeled input per cell');

    await page.setViewportSize({ width: 390, height: 844 });
    const progress = page.getByRole('progressbar', { name: /پاسخ/ });
    const initialProgress = await progress.getAttribute('aria-valuenow');
    assert.equal(Number(initialProgress), 0, 'Source prompts alone are not completed answers');
    const originalRowCount = worksheet.fields[0].initialRows.length;
    await page.getByRole('button', { name: /افزودن ردیف/ }).first().click();
    await firstRows().nth(originalRowCount).waitFor();
    await saved();
    assert.equal(await progress.getAttribute('aria-valuenow'), initialProgress, 'Adding an empty row must not count as an answer');
    await firstRows().last().locator(cellSelector).nth(1).fill('پاسخ آزمایشی برای ردیف تازه');
    await saved();
    assert.ok(Number(await progress.getAttribute('aria-valuenow')) > 0, 'A written answer advances progress');
    await page.reload();
    await waitForm();
    assert.equal(await firstRows().count(), originalRowCount + 1);
    assert.equal(await firstRows().last().locator(cellSelector).nth(1).inputValue(), 'پاسخ آزمایشی برای ردیف تازه', 'A new row answer must survive reload');
    page.once('dialog', (dialog) => dialog.dismiss());
    await firstRows().last().getByRole('button', { name: /حذف ردیف/ }).click();
    assert.equal(await firstRows().count(), originalRowCount + 1, 'Canceling row deletion must preserve the answer');
    assert.equal(await firstRows().last().locator(cellSelector).nth(1).inputValue(), 'پاسخ آزمایشی برای ردیف تازه');
    page.once('dialog', (dialog) => dialog.accept());
    await firstRows().last().getByRole('button', { name: /حذف ردیف/ }).click();
    await saved();
    await page.reload();
    await waitForm();
    assert.equal(await firstRows().count(), originalRowCount, 'Removing a row must survive reload');
    assert.equal(Number(await progress.getAttribute('aria-valuenow')), 0, 'Removing the only answer returns progress to zero');
    console.log('PASS empty-row progress, confirmed row deletion and added/removed row persistence');

    const previous = page.locator('.worksheet-page a[href="/workbook/W-03-09"]');
    const next = page.locator('.worksheet-page a[href="/workbook/W-03-11"]');
    assert.equal(await previous.count(), 1);
    assert.equal(await next.count(), 1);
    assert.match(await previous.innerText(), /تمرین ۹/);
    assert.match(await next.innerText(), /تمرین ۱۱/);
    await next.click();
    await page.waitForURL((url) => url.pathname.replace(/\/$/, '') === '/workbook/W-03-11');
    await waitForm();
    await page.locator('.worksheet-page a[href="/workbook/W-03-10"]').click();
    await page.waitForURL((url) => url.pathname.replace(/\/$/, '') === '/workbook/W-03-10');
    await waitForm();
    await page.locator('.worksheet-page a[href="/workbook?chapter=3"]').first().click();
    await page.waitForURL((url) => url.pathname.replace(/\/$/, '') === '/workbook' && url.searchParams.get('chapter') === '3');
    await page.locator('a[data-workbook-card]').first().waitFor();
    assert.equal(await page.locator('[data-workbook-chapter="3"]').getAttribute('aria-pressed'), 'true');
    assert.ok((await page.locator('a[data-workbook-card]').evaluateAll((links) => links.map((link) => link.getAttribute('href')))).every((href) => href.startsWith('/workbook/W-03-')), 'Return to exercises must retain the current chapter');

    await page.locator('.workbook-search-details > summary').click();
    const search = page.getByRole('searchbox');
    for (const query of ['تمرین ۱۰', 'تمرین ١٠', 'تمرین 10']) {
      await search.fill(query);
      await page.waitForURL((url) => url.searchParams.get('q') === query);
      await page.waitForFunction(() => document.querySelectorAll('a[data-workbook-card]').length === 1);
      assert.equal(await page.locator('a[data-workbook-card]').getAttribute('href'), '/workbook/W-03-10');
    }
    // Unlike fill(), sequential key events exercise controlled input rendering
    // while App Router is still applying the previous URL transition.
    await search.fill('');
    await search.pressSequentially('تمرین ۱۰', { delay: 0 });
    assert.equal(await search.inputValue(), 'تمرین ۱۰', 'Fast typing must retain every character');
    await page.waitForURL((url) => url.searchParams.get('q') === 'تمرین ۱۰');
    await page.waitForFunction(() => document.querySelectorAll('a[data-workbook-card]').length === 1);
    assert.equal(await page.locator('a[data-workbook-card]').getAttribute('href'), '/workbook/W-03-10');
    // External URL navigation and browser Back must also update the local input.
    await page.evaluate(() => {
      const params = new URLSearchParams(location.search);
      params.set('q', 'تمرین ۱۱');
      history.pushState(null, '', `${location.pathname}?${params}`);
    });
    await page.waitForFunction(() => document.querySelector('input[type="search"]').value === 'تمرین ۱۱');
    await page.waitForFunction(() => document.querySelector('[data-workbook-card]')?.getAttribute('href') === '/workbook/W-03-11');
    await page.goBack();
    await page.waitForFunction(() => document.querySelector('input[type="search"]').value === 'تمرین ۱۰');
    await page.waitForFunction(() => document.querySelector('[data-workbook-card]')?.getAttribute('href') === '/workbook/W-03-10');
    await assertNoOverflow('Mobile workbook filters');
    await snapshot('workbook-index-mobile');
    const resetFilters = page.getByRole('button', { name: /پاک کردن فیلتر|حذف فیلتر|بازنشانی فیلتر/ });
    await resetFilters.click();
    await page.waitForURL((url) => !url.searchParams.has('q') && !url.searchParams.has('chapter') && !url.searchParams.has('category'));
    // The address bar updates before App Router renders the cleared filters.
    await resetFilters.waitFor({ state: 'hidden' });
    assert.equal(await page.locator('input[aria-label="جستجو"]').inputValue(), '');
    assert.equal(await page.locator('[data-workbook-all-chapters]').getAttribute('aria-pressed'), 'true');
    console.log('PASS human exercise labels, previous/next navigation, chapter return, fast typing, URL/Back synchronization and Persian/Arabic digit search');
  } catch (error) {
    if (screenshotDir) {
      await page.screenshot({ path: path.join(screenshotDir, 'workbook-failure.png'), fullPage: true }).catch(() => {});
      fs.writeFileSync(path.join(screenshotDir, 'workbook-failure.html'), await page.content().catch(() => ''));
    }
    throw error;
  }
}

module.exports = { testWorkbookExperience };
