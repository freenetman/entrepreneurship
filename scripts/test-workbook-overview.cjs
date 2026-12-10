const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { worksheets } = require('../content/manifest.json');

const stages = [
  { id: 'discover', first: 1, last: 4, completed: 1 },
  { id: 'market', first: 5, last: 8, completed: 1 },
  { id: 'resources', first: 9, last: 12, completed: 0 },
  { id: 'grow', first: 13, last: 16, completed: 1 },
];

/** Use a separate database so fixtures never change the reading/offline regressions. */
async function testWorkbookOverview(browser, base, screenshotDir) {
  const origin = base.replace(/\/$/, '');
  const context = await browser.newContext({ viewport: { width: 1440, height: 1000 } });
  const errors = [];
  context.on('page', page => page.on('pageerror', error => errors.push(error.message)));
  await context.addInitScript(() => {
    try { localStorage.setItem('entrepreneurship:install-prompt-seen:v1', '1'); } catch { /* Optional preference. */ }
  });
  const page = await context.newPage();
  const overview = () => page.locator('[data-workbook-overview][data-progress-state="ready"]');
  const ready = () => overview().waitFor();
  const cards = () => page.locator('a[data-workbook-card]');
  const stageButton = id => page.locator(`.workbook-stage-button[data-learning-stage="${id}"]`);
  const chapterButton = id => page.locator(`[data-workbook-chapter="${id}"]`);
  const allChapters = () => page.locator('[data-workbook-all-chapters]');
  const scopeFilters = () => page.locator('.workbook-scope-details');
  async function openScope() {
    if (!await scopeFilters().evaluate(element => element.open)) await scopeFilters().locator('summary').click();
    await stageButton('discover').waitFor({ state: 'visible' });
  }
  const extraFilters = () => page.locator('.workbook-search-details');
  const statusFilter = () => page.getByRole('combobox', { name: 'فیلتر وضعیت', exact: true });
  const search = () => page.getByRole('searchbox', { name: 'جستجو', exact: true });
  const resume = () => page.locator('[data-workbook-resume]');
  const hrefs = items => items.map(item => '/workbook/' + item.id);

  async function openFilters() {
    if (!await extraFilters().evaluate(element => element.open)) await extraFilters().locator('summary').click();
    await search().waitFor();
  }

  async function assertChapterAvailability(stage) {
    await page.waitForFunction(stage => {
      const buttons = [...document.querySelectorAll('[data-workbook-chapter]')];
      return buttons.length === 16 && buttons.every(button => {
        const id = Number(button.dataset.workbookChapter);
        return button.disabled === Boolean(stage && (id < stage.first || id > stage.last));
      });
    }, stage);
    for (let id = 1; id <= 16; id++) {
      assert.equal(await chapterButton(id).isDisabled(), Boolean(stage && (id < stage.first || id > stage.last)), `Chapter ${id} availability must follow the explicitly selected stage`);
    }
  }

  async function waitCards(expected) {
    await page.waitForFunction(expectedLinks => {
      const current = [...document.querySelectorAll('a[data-workbook-card]')].map(link => link.getAttribute('href'));
      return JSON.stringify(current) === JSON.stringify(expectedLinks);
    }, expected);
    assert.deepEqual(await cards().evaluateAll(links => links.map(link => link.getAttribute('href'))), expected);
  }

  function numbersIn(text) {
    const normalized = text.replace(/[۰-۹]/g, digit => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(digit)))
      .replace(/[٠-٩]/g, digit => String('٠١٢٣٤٥٦٧٨٩'.indexOf(digit))).replace(/[,٬]/g, '');
    return (normalized.match(/\d+/g) ?? []).map(Number);
  }

  async function countText(locator) {
    const text = await locator.innerText();
    const numbers = numbersIn(text);
    assert.equal(numbers.length, 1, `A count must expose one unambiguous number: ${text}`);
    return numbers[0];
  }

  async function assertTotals(completed, started) {
    const totals = overview().locator('[data-workbook-totals]');
    assert.equal(await countText(totals.locator('[data-workbook-count="complete"]')), completed);
    assert.equal(await countText(totals.locator('[data-workbook-count="started"]')), started);
    assert.equal(await countText(totals.locator('[data-workbook-count="new"]')), worksheets.length - completed - started);
    assert.deepEqual(numbersIn(await overview().locator('[data-workbook-remaining]').innerText()), [worksheets.length - completed, worksheets.length]);
    const bar = totals.getByRole('progressbar', { name: 'تمرین‌های تکمیل‌شده', exact: true });
    assert.equal(await bar.getAttribute('aria-valuenow'), String(completed));
    assert.equal(await bar.getAttribute('aria-valuemax'), String(worksheets.length));
  }

  async function storedData() {
    return page.evaluate(() => new Promise((resolve, reject) => {
      const request = indexedDB.open('entrepreneurship-v1', 1);
      request.onerror = () => reject(request.error);
      request.onsuccess = () => {
        const database = request.result;
        const transaction = database.transaction(['worksheet-status', 'worksheet-answers'], 'readonly');
        const statuses = transaction.objectStore('worksheet-status').getAll();
        const answers = transaction.objectStore('worksheet-answers').getAll();
        transaction.oncomplete = () => { database.close(); resolve({ statuses: statuses.result, answers: answers.result }); };
        transaction.onerror = transaction.onabort = () => { database.close(); reject(transaction.error); };
      };
    }));
  }

  async function seedStatuses(rows) {
    await page.evaluate(rows => new Promise((resolve, reject) => {
      const request = indexedDB.open('entrepreneurship-v1', 1);
      request.onerror = () => reject(request.error);
      request.onsuccess = () => {
        const database = request.result;
        const transaction = database.transaction(['worksheet-status', 'worksheet-answers'], 'readwrite');
        transaction.objectStore('worksheet-status').clear();
        transaction.objectStore('worksheet-answers').clear();
        for (const row of rows) transaction.objectStore('worksheet-status').put(row);
        transaction.oncomplete = () => { database.close(); resolve(); };
        transaction.onerror = transaction.onabort = () => { database.close(); reject(transaction.error); };
      };
    }), rows);
    await page.reload();
    await ready();
  }

  async function snapshot(name, fullPage = false) {
    if (!screenshotDir) return;
    fs.mkdirSync(screenshotDir, { recursive: true });
    await page.evaluate(() => document.fonts.ready);
    await page.screenshot({ path: path.join(screenshotDir, `${name}.png`), fullPage });
  }

  async function noOverflow(label) {
    await page.evaluate(async () => {
      await document.fonts.ready;
      await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    });
    const dimensions = await page.evaluate(() => ({ viewport: innerWidth, content: document.documentElement.scrollWidth }));
    assert.ok(dimensions.content <= dimensions.viewport + 1, `${label} overflows horizontally: ${JSON.stringify(dimensions)}`);
    for (const control of await page.locator('.workbook-stage-button, [data-workbook-resume], .workbook-filter-panel :is(input, select, button, summary)').all()) {
      if (!await control.isVisible()) continue;
      const bounds = await control.boundingBox();
      assert.ok(bounds && bounds.width >= 44 && bounds.height >= 44, `${label}: workbook controls need usable touch targets`);
    }
  }

  try {
    await page.goto(`${origin}/workbook`);
    await ready();
    await assertTotals(0, 0);
    assert.equal(await resume().getAttribute('href'), '/workbook/W-01-01');
    await waitCards(hrefs(worksheets.slice(0, 12)));
    assert.equal(await page.locator('[data-workbook-chapter]').count(), 16, 'Every chapter must be available as a numbered control');
    assert.equal(await page.locator('.workbook-chapter-cluster').count(), 4, 'Chapter numbers must retain their four stage groups');
    assert.equal(await allChapters().getAttribute('aria-pressed'), 'true', 'All chapters must be selected initially');
    await assertChapterAvailability(null);
    assert.equal(await extraFilters().evaluate(element => element.open), false, 'Additional filters should start collapsed');
    assert.equal(await scopeFilters().evaluate(element => element.open), false, 'Stage and chapter filters should start collapsed');
    await openScope();
    assert.equal(await chapterButton(1).isVisible(), true);
    await scopeFilters().locator('summary').click();
    assert.equal(await chapterButton(1).isVisible(), false);
    assert.equal(await stageButton('discover').isVisible(), false);
    assert.equal(await page.locator('.workbook-intro [data-page-title] svg').count(), 1, 'The workbook title needs its shared visual heading');
    assert.equal(await page.locator('.workbook-utilities a[href*="downloads"]').count(), 0, 'The workbook header must omit its PDF shortcut');
    await page.goto(`${origin}/workbook?stage=discover&chapter=13`);
    await ready();
    await assertChapterAvailability(stages[0]);
    await waitCards(hrefs(worksheets.filter(item => item.chapterId <= 4).slice(0, 12)));
    assert.equal(await allChapters().getAttribute('aria-pressed'), 'true', 'A conflicting chapter in an old URL must not override its explicit stage');
    await page.goto(`${origin}/workbook`);
    await ready();

    const now = Date.now();
    const row = (worksheetId, isComplete, order, percentFilled = isComplete ? 100 : 25) => ({
      worksheetId, isComplete, percentFilled,
      startedAt: now - 10000, lastUpdatedAt: now - 10000 + order * 100,
      ...(isComplete ? { completedAt: now - 10000 + order * 100 } : {}),
    });
    // Both ghost records are newer than real work; a filled but unconfirmed
    // exercise is still unfinished. A newer completed exercise cannot steal resume.
    const seeded = [
      row('W-01-01', true, 10), row('W-01-02', false, 20),
      row('W-05-01', true, 30), row('W-05-02', false, 70),
      row('W-09-01', false, 40, 100), row('W-13-01', true, 90),
      row('W-01-99', true, 95), row('W-99-99', false, 99),
    ];
    await seedStatuses(seeded);
    await openScope();
    const originalData = await storedData();
    await assertTotals(3, 3);
    assert.equal(await resume().getAttribute('href'), '/workbook/W-05-02');
    for (const stage of stages) {
      const button = stageButton(stage.id);
      assert.equal(await button.count(), 1);
      assert.equal(await button.getAttribute('aria-pressed'), 'false');
      assert.ok(await button.locator('svg').count() > 0, 'Each stage needs its shared visual symbol');
      assert.equal(await countText(button.locator('[data-workbook-stage-complete]')), stage.completed);
      assert.equal(await countText(button.locator('[data-workbook-stage-total]')), worksheets.filter(item => item.chapterId >= stage.first && item.chapterId <= stage.last).length);
    }
    assert.equal(await page.locator('a[data-workbook-card][href="/workbook/W-01-01"]').getAttribute('data-status'), 'complete');
    assert.equal(await page.locator('a[data-workbook-card][href="/workbook/W-01-02"]').getAttribute('data-status'), 'started');
    assert.doesNotMatch(await page.locator('.workbook-shell').innerText(), /W-\d{2}-\d{2}/, 'Stable storage IDs must not leak into public labels');

    await openScope();
    await openFilters();
    await page.getByRole('button', { name: 'ضروری', exact: true }).click();
    await chapterButton(5).focus();
    await page.keyboard.press('Enter');
    await statusFilter().selectOption('started');
    await waitCards(['/workbook/W-05-02']);
    assert.equal(await stageButton('market').getAttribute('aria-pressed'), 'false', 'A chapter-only selection must not silently constrain the stage');
    assert.equal(await chapterButton(5).getAttribute('aria-pressed'), 'true');
    assert.equal(await allChapters().getAttribute('aria-pressed'), 'false');
    await assertChapterAvailability(null);
    await search().pressSequentially('تمرین ۲', { delay: 0 });
    await page.waitForURL(url => url.searchParams.get('q') === 'تمرین ۲' && url.searchParams.get('status') === 'started');
    assert.equal(await search().inputValue(), 'تمرین ۲', 'Fast typing must survive combined filter transitions');
    await page.reload();
    await ready();
    await waitCards(['/workbook/W-05-02']);
    assert.equal(await chapterButton(5).getAttribute('aria-pressed'), 'true');
    assert.equal(await extraFilters().evaluate(element => element.open), true, 'Linked filters must reveal the active search controls');
    assert.equal(await statusFilter().inputValue(), 'started');
    assert.equal(await search().inputValue(), 'تمرین ۲');

    await openScope();
    await stageButton('resources').click();
    await page.waitForURL(url => url.searchParams.get('stage') === 'resources' && !url.searchParams.has('chapter') && !url.searchParams.has('page'));
    await assertChapterAvailability(stages[2]);
    assert.equal(await allChapters().getAttribute('aria-pressed'), 'true');
    await scopeFilters().locator('summary').click();
    assert.equal(await stageButton('resources').isVisible(), false);
    assert.match(await scopeFilters().locator('summary').innerText(), /گام سوم/);
    await openScope();
    const combined = new URL(page.url()).searchParams;
    assert.equal(combined.get('category'), 'core');
    assert.equal(combined.get('status'), 'started');
    assert.equal(combined.get('q'), 'تمرین ۲');
    await waitCards([]);
    await page.locator('.workbook-empty').waitFor();
    await search().fill('تمرین ۱');
    await waitCards(['/workbook/W-09-01']);
    assert.equal(await cards().getAttribute('data-status'), 'started', '100% filled must not imply explicit completion');

    await statusFilter().selectOption('');
    await search().fill('');
    const resourceCore = worksheets.filter(item => item.chapterId >= 9 && item.chapterId <= 12 && item.category === 'core');
    await waitCards(hrefs(resourceCore.slice(0, 12)));
    await page.getByRole('button', { name: 'صفحه بعدی', exact: true }).click();
    await page.waitForURL(url => url.searchParams.get('page') === '2');
    await waitCards(hrefs(resourceCore.slice(12, 24)));
    await page.goBack();
    await page.waitForURL(url => !url.searchParams.has('page') && url.searchParams.get('stage') === 'resources');
    await waitCards(hrefs(resourceCore.slice(0, 12)));
    await page.goForward();
    await page.waitForURL(url => url.searchParams.get('page') === '2');
    await waitCards(hrefs(resourceCore.slice(12, 24)));

    await stageButton('market').click();
    await page.waitForURL(url => url.searchParams.get('stage') === 'market' && !url.searchParams.has('page'));
    await chapterButton(6).click();
    await page.waitForURL(url => url.searchParams.get('chapter') === '6' && url.searchParams.get('stage') === 'market');
    await assertChapterAvailability(stages[1]);
    await allChapters().click();
    await page.waitForURL(url => !url.searchParams.has('chapter') && url.searchParams.get('stage') === 'market');
    await waitCards(hrefs(worksheets.filter(item => item.chapterId >= 5 && item.chapterId <= 8 && item.category === 'core').slice(0, 12)));
    await page.getByRole('button', { name: 'همه‌ی گام‌ها', exact: true }).click();
    await assertChapterAvailability(null);
    await chapterButton(13).click();
    await page.waitForURL(url => url.searchParams.get('chapter') === '13' && !url.searchParams.has('stage'));
    await waitCards(hrefs(worksheets.filter(item => item.chapterId === 13 && item.category === 'core').slice(0, 12)));
    assert.equal(await chapterButton(13).getAttribute('aria-pressed'), 'true');
    await stageButton('discover').click();
    await page.waitForURL(url => url.searchParams.get('stage') === 'discover' && !url.searchParams.has('chapter'));
    await assertChapterAvailability(stages[0]);
    await page.waitForFunction(() => document.querySelector('.workbook-stage-button[data-learning-stage="discover"]')?.getAttribute('aria-pressed') === 'true');
    await stageButton('discover').click();
    await page.waitForURL(url => !url.searchParams.has('stage') && !url.searchParams.has('chapter'));
    await page.getByRole('button', { name: 'پاک کردن فیلترها', exact: true }).click();
    await page.waitForURL(url => !url.search);
    await waitCards(hrefs(worksheets.slice(0, 12)));
    assert.equal(await extraFilters().evaluate(element => element.open), false, 'Clearing all filters should return to the compact view');
    await openFilters();
    await statusFilter().selectOption('complete');
    await waitCards(['/workbook/W-01-01', '/workbook/W-05-01', '/workbook/W-13-01']);
    await statusFilter().selectOption('new');
    const storedIds = new Set(seeded.map(item => item.worksheetId));
    await waitCards(hrefs(worksheets.filter(item => !storedIds.has(item.id)).slice(0, 12)));
    assert.ok((await cards().evaluateAll(elements => elements.map(element => element.dataset.status))).every(status => status === 'new'));
    await statusFilter().selectOption('');
    await waitCards(hrefs(worksheets.slice(0, 12)));
    await assertTotals(3, 3);
    assert.deepEqual(await storedData(), originalData, 'Browsing and filtering the index must not write answers or complete exercises');

    // Exercise the real continuation and timestamp writes, not just seeded records.
    await resume().click();
    await page.waitForURL(url => url.pathname === '/workbook/W-05-02');
    await page.locator('.worksheet-page table :is(input, textarea)').first().waitFor();
    await page.goto(`${origin}/workbook/W-01-02`);
    const olderAnswer = page.locator('.worksheet-page table :is(input, textarea)').nth(1);
    await olderAnswer.waitFor();
    const revisitData = await storedData();
    assert.ok(revisitData.statuses.find(item => item.worksheetId === 'W-01-02').lastUpdatedAt > revisitData.statuses.find(item => item.worksheetId === 'W-05-02').lastUpdatedAt, 'Revisiting unfinished work must refresh its continuation timestamp');
    const laterPage = await context.newPage();
    await laterPage.goto(`${origin}/workbook/W-09-01`);
    await laterPage.locator('.worksheet-page table :is(input, textarea)').first().waitFor();
    await olderAnswer.fill('پاسخ تازه برای ادامه‌ی تمرین');
    await page.getByText('ذخیره شد ✓', { exact: true }).waitFor();
    await laterPage.close();
    const editedData = await storedData();
    assert.ok(editedData.answers.length > 0, 'The fixture edit must persist a real answer');
    assert.equal(editedData.statuses.find(item => item.worksheetId === 'W-01-02').isComplete, false, 'Saving an answer must not complete an exercise');
    assert.ok(editedData.statuses.find(item => item.worksheetId === 'W-01-02').lastUpdatedAt > editedData.statuses.find(item => item.worksheetId === 'W-09-01').lastUpdatedAt, 'A saved edit must make the edited unfinished exercise the latest work');
    await page.goto(`${origin}/workbook`);
    await ready();
    assert.equal(await resume().getAttribute('href'), '/workbook/W-01-02');
    await page.goto(`${origin}/workbook/W-13-01`);
    await page.getByRole('status').filter({ hasText: 'این تمرین را تکمیل‌شده علامت زده‌اید' }).waitFor();
    await page.locator('.worksheet-page table :is(input, textarea)').first().fill('بازبینی پاسخ تمرین تکمیل‌شده');
    await page.getByText('ذخیره شد ✓', { exact: true }).waitFor();
    await page.goto(`${origin}/workbook`);
    await ready();
    await assertTotals(3, 3);
    assert.equal(await resume().getAttribute('href'), '/workbook/W-01-02', 'Reviewing completed work must not displace unfinished continuation');
    assert.equal((await storedData()).statuses.find(item => item.worksheetId === 'W-13-01').isComplete, true);

    const referencePage = await context.newPage();
    for (const theme of ['light', 'dark']) {
      await page.evaluate(theme => localStorage.setItem('theme', theme), theme);
      await page.reload();
      await ready();
      await referencePage.goto(origin + '/');
      const homeStages = referencePage.locator('.learning-atlas .learning-stage[data-learning-stage]');
      await homeStages.first().waitFor();
      const homeColors = await homeStages.evaluateAll(elements => Object.fromEntries(elements.map(element => [element.dataset.learningStage, getComputedStyle(element).getPropertyValue('--stage-accent').trim()])));
      const workbookColors = await page.locator('.workbook-stage-button').evaluateAll(elements => Object.fromEntries(elements.map(element => [element.dataset.learningStage, getComputedStyle(element).getPropertyValue('--stage-accent').trim()])));
      assert.deepEqual(workbookColors, homeColors, `${theme}: workbook stages must use the landing page's color identity`);
      assert.equal(new Set(Object.values(workbookColors)).size, 4, `${theme}: all four stages need distinct colors`);
      for (const width of [320, 390, 768, 1440]) {
        await page.setViewportSize({ width, height: width < 768 ? 844 : 1000 });
        if (await scopeFilters().evaluate(element => element.open)) await scopeFilters().locator('summary').click();
        if (await extraFilters().evaluate(element => element.open)) await extraFilters().locator('summary').click();
        await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
        await noOverflow(`${theme} workbook at ${width}px`);
        if (width === 390 || width === 1440) await snapshot(`workbook-overview-${width}-${theme}`, width === 1440);
        await openScope();
        await openFilters();
        await noOverflow(`${theme} expanded workbook filters at ${width}px`);
        if (width === 390) {
          await page.locator('.workbook-filter-panel').scrollIntoViewIfNeeded();
          await snapshot(`workbook-overview-filters-${width}-${theme}`);
          await extraFilters().locator('summary').click();
          await stageButton('discover').click();
          await assertChapterAvailability(stages[0]);
          await page.locator('.workbook-chapter-selector').scrollIntoViewIfNeeded();
          await snapshot(`workbook-chapters-${width}-${theme}`);
          await page.getByRole('button', { name: 'همه‌ی گام‌ها', exact: true }).click();
          await page.locator('.workbook-chapter-group').first().evaluate(element => window.scrollTo({ top: window.scrollY + element.getBoundingClientRect().top - 80, behavior: 'instant' }));
          await snapshot(`workbook-overview-cards-${width}-${theme}`);
        }
      }
    }
    await referencePage.close();
    assert.deepEqual(errors, [], 'Workbook overview must not produce browser errors');
    console.log('PASS workbook overview: current exercise counts, continuation, grouped chapter availability, compact filters, URL history and responsive layouts');
  } catch (error) {
    if (screenshotDir) {
      fs.mkdirSync(screenshotDir, { recursive: true });
      await page.screenshot({ path: path.join(screenshotDir, 'workbook-overview-failure.png'), fullPage: true }).catch(() => {});
      fs.writeFileSync(path.join(screenshotDir, 'workbook-overview-failure.html'), await page.content().catch(() => ''));
    }
    throw error;
  } finally {
    await context.close();
  }
}

module.exports = { testWorkbookOverview };
