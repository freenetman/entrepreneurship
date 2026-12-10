const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const manifest = require('../content/manifest.json');
const chapterOne = require('../content/chapters/chapter-01.json');
const chapterTwo = require('../content/chapters/chapter-02.json');

const noticeHiddenKey = 'entrepreneurship:learning-data-notice:hidden:v1';
const noticeSeenKey = 'entrepreneurship:learning-data-notice:seen:v1';
const recentReadingKey = 'learning-location:recent';
const fa = value => String(value).replace(/\d/g, digit => '۰۱۲۳۴۵۶۷۸۹'[Number(digit)]);

/** Isolated fixtures never change the workbook/reader regression suite's saved data. */
async function testMyLearningExperience(browser, base, screenshotDir) {
  const origin = base.replace(/\/$/, '');
  const contexts = [];
  const errors = [];
  async function createContext(options = {}) {
    const context = await browser.newContext({ viewport: { width: 1440, height: 1000 }, ...options });
    contexts.push(context);
    context.on('page', page => page.on('pageerror', error => errors.push(error.message)));
    await context.addInitScript(() => {
      try { localStorage.setItem('entrepreneurship:install-prompt-seen:v1', '1'); } catch { /* Optional storage. */ }
    });
    return context;
  }
  async function openDashboard(context) {
    const page = await context.newPage();
    await page.goto(`${origin}/my-learning`);
    await page.locator('[data-learning-dashboard]').waitFor();
    await page.locator('[data-learning-chapter="1"]').waitFor();
    return page;
  }
  const notice = page => page.getByRole('dialog', { name: 'درباره‌ی ذخیره‌ی پیشرفت', exact: true });
  async function focusedInside(page, locator) {
    assert.ok(await locator.evaluate(element => element.contains(document.activeElement)), 'Keyboard focus must remain inside the open data notice');
  }
  async function seedProgress(page) {
    const now = Date.now();
    await page.evaluate(async ({ now, sectionIds }) => {
      await new Promise((resolve, reject) => {
        const request = indexedDB.open('entrepreneurship-v1', 1);
        request.onerror = () => reject(request.error);
        request.onsuccess = () => {
          const database = request.result;
          const transaction = database.transaction(['reading-progress', 'worksheet-status'], 'readwrite');
          transaction.objectStore('reading-progress').clear();
          transaction.objectStore('worksheet-status').clear();
          transaction.objectStore('reading-progress').put({
            chapterId: 1, visitedSectionIds: [...sectionIds, sectionIds[0], 'removed-section'],
            totalSections: 1, percentComplete: 100, startedAt: now - 1000,
            lastVisitedAt: now, lastSectionId: sectionIds[0],
          });
          const status = (worksheetId, isComplete) => ({
            worksheetId, isComplete, percentFilled: isComplete ? 100 : 50,
            startedAt: now - 1000, lastUpdatedAt: now,
          });
          for (const item of [status('W-01-01', true), status('W-01-02', false), status('W-01-99', true)]) {
            transaction.objectStore('worksheet-status').put(item);
          }
          transaction.oncomplete = () => { database.close(); resolve(); };
          transaction.onerror = () => { database.close(); reject(transaction.error); };
          transaction.onabort = () => { database.close(); reject(transaction.error); };
        };
      });
    }, { now, sectionIds: chapterOne.sections.slice(0, 3).map(section => section.id) });
    await page.reload();
    await page.locator('[data-learning-chapter="1"]').waitFor();
  }
  async function noOverflow(page, label) {
    await page.evaluate(async () => {
      await document.fonts.ready;
      await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    });
    const dimensions = await page.evaluate(() => ({ viewport: innerWidth, content: document.documentElement.scrollWidth }));
    assert.ok(dimensions.content <= dimensions.viewport + 1, `${label} overflows horizontally: ${JSON.stringify(dimensions)}`);
  }
  async function screenshot(page, name, fullPage = false) {
    if (!screenshotDir) return;
    fs.mkdirSync(screenshotDir, { recursive: true });
    await page.evaluate(() => document.fonts.ready);
    await page.screenshot({ path: path.join(screenshotDir, `${name}.png`), fullPage });
  }
  async function assertCountBar(container, label, completed, total) {
    const bar = container.getByRole('progressbar', { name: label, exact: true });
    assert.equal(await bar.getAttribute('aria-valuenow'), String(completed));
    assert.equal(await bar.getAttribute('aria-valuemax'), String(total));
    assert.match(await bar.getAttribute('aria-valuetext'), new RegExp(`${fa(completed)} از ${fa(total)}`));
  }

  try {
    const sessionContext = await createContext();
    const sessionPage = await openDashboard(sessionContext);
    const initialNotice = notice(sessionPage);
    await initialNotice.waitFor({ state: 'visible' });
    assert.equal(await initialNotice.getByRole('checkbox', { name: 'دیگر نمایش نده', exact: true }).isChecked(), false);
    await focusedInside(sessionPage, initialNotice);
    const focusable = [];
    for (const control of await initialNotice.locator('a[href], button, input').all()) {
      if (await control.isVisible() && await control.isEnabled()) focusable.push(control);
    }
    assert.ok(focusable.length >= 2);
    await focusable[0].focus();
    await sessionPage.keyboard.press('Shift+Tab');
    assert.ok(await focusable.at(-1).evaluate(element => element === document.activeElement), 'Shift+Tab must wrap within the dialog');
    await sessionPage.keyboard.press('Tab');
    assert.ok(await focusable[0].evaluate(element => element === document.activeElement), 'Tab must wrap within the dialog');
    await screenshot(sessionPage, 'my-learning-data-notice');
    await sessionPage.keyboard.press('Escape');
    await initialNotice.waitFor({ state: 'hidden' });
    assert.equal(await sessionPage.evaluate(key => sessionStorage.getItem(key), noticeSeenKey), '1');
    assert.equal(await sessionPage.evaluate(key => localStorage.getItem(key), noticeHiddenKey), null, 'Escape must not opt out permanently');
    // Native dialog close events can be queued; the automatic notice must return
    // keyboard users to the main continuation action, not merely any outside node.
    await sessionPage.waitForFunction(() => document.activeElement === document.querySelector('.learning-resume-link'));
    await sessionPage.reload();
    await sessionPage.locator('[data-learning-chapter="1"]').waitFor();
    assert.equal(await notice(sessionPage).isVisible(), false, 'An unchecked dismissal lasts for this browser session');
    const noticeTrigger = sessionPage.getByRole('button', { name: 'درباره‌ی ذخیره‌ی پیشرفت', exact: true });
    await noticeTrigger.click();
    await notice(sessionPage).waitFor({ state: 'visible' });
    await notice(sessionPage).getByRole('button', { name: 'متوجه شدم', exact: true }).click();
    await notice(sessionPage).waitFor({ state: 'hidden' });
    await sessionPage.waitForFunction(element => element === document.activeElement, await noticeTrigger.elementHandle());
    assert.equal(await sessionPage.evaluate(key => localStorage.getItem(key), noticeHiddenKey), null, 'Acknowledging without checking must not become a permanent opt-out');

    const optOutContext = await createContext({ storageState: await sessionContext.storageState() });
    const optOutPage = await openDashboard(optOutContext);
    await notice(optOutPage).waitFor({ state: 'visible' });
    await notice(optOutPage).getByRole('checkbox', { name: 'دیگر نمایش نده', exact: true }).check();
    await notice(optOutPage).getByRole('button', { name: 'متوجه شدم', exact: true }).click();
    await notice(optOutPage).waitFor({ state: 'hidden' });
    assert.equal(await optOutPage.evaluate(key => localStorage.getItem(key), noticeHiddenKey), '1');
    const savedPreferences = await optOutContext.storageState();
    await sessionContext.close();
    await optOutContext.close();

    const learningContext = await createContext({ storageState: savedPreferences });
    const page = await openDashboard(learningContext);
    assert.equal(await notice(page).isVisible(), false, 'The explicit opt-out must survive a new browser session');
    assert.equal(await page.locator('[data-learning-chapter]').count(), manifest.chapters.length);
    await assertCountBar(page.locator('[data-learning-summary="reading"]'), 'بخش‌های خوانده‌شده', 0, 200);
    await assertCountBar(page.locator('[data-learning-summary="exercises"]'), 'تمرین‌های تکمیل‌شده', 0, manifest.worksheets.length);
    const firstDestination = new URL(await page.locator('.learning-resume-link').getAttribute('href'), page.url());
    assert.equal(firstDestination.pathname, '/course/chapter-01', 'A fresh learner needs a real starting destination');
    console.log('PASS learning data notice: keyboard trapping, session dismissal and explicit persistent opt-out');

    await seedProgress(page);
    const readingSummary = page.locator('[data-learning-summary="reading"]');
    const exerciseSummary = page.locator('[data-learning-summary="exercises"]');
    await assertCountBar(readingSummary, 'بخش‌های خوانده‌شده', 1, 200);
    await assertCountBar(exerciseSummary, 'تمرین‌های تکمیل‌شده', 1, manifest.worksheets.length);
    const readingText = (await readingSummary.innerText()).replace(/\s+/g, ' ');
    const exerciseText = (await exerciseSummary.innerText()).replace(/\s+/g, ' ');
    assert.ok(readingText.includes('۱ از ۲۰۰ بخش خوانده‌شده'), 'Study completion needs an explicit visible unit and denominator');
    assert.ok(readingText.includes('۱۹۹ بخش باقی‌مانده'));
    assert.ok(exerciseText.includes(`۱ از ${fa(manifest.worksheets.length)} تمرین تکمیل‌شده`));
    assert.ok(exerciseText.includes(`${fa(manifest.worksheets.length - 1)} تمرین باقی‌مانده`));
    const exerciseBreakdown = await exerciseSummary.locator('dl').evaluate(element => Object.fromEntries(
      Array.from(element.querySelectorAll('dt')).map(term => [term.textContent.trim(), term.nextElementSibling?.textContent.trim()])
    ));
    assert.equal(exerciseBreakdown['در حال انجام'], '۱');
    assert.equal(exerciseBreakdown['شروع‌نشده'], fa(manifest.worksheets.length - 2));
    assert.doesNotMatch(await page.locator('[data-learning-dashboard]').innerText(), /برگه/);
    const firstChapter = page.locator('[data-learning-chapter="1"]');
    await assertCountBar(firstChapter, 'مطالعه‌ی فصل ۱', 1, 11);
    await assertCountBar(firstChapter, 'تمرین‌های فصل ۱', 1, 9);
    assert.equal(await firstChapter.locator('.learning-chapter-reading-link').count(), 1);
    assert.equal(await firstChapter.locator('.learning-chapter-practice-link').count(), 1);
    const practiceDestination = new URL(await firstChapter.locator('.learning-chapter-practice-link').getAttribute('href'), page.url());
    assert.equal(practiceDestination.pathname, '/workbook/W-01-02', 'Practice continuation should choose the unfinished known exercise');

    const nextAnchor = chapterTwo.sections[5].id;
    await page.goto(`${origin}/course/${chapterTwo.slug}#${nextAnchor}`);
    await page.locator('.chapter-reader[data-reading-ready="true"]').waitFor();
    await page.waitForFunction(({ key, anchor }) => {
      try { return JSON.parse(localStorage.getItem(key))?.anchor === anchor; } catch { return false; }
    }, { key: recentReadingKey, anchor: nextAnchor });
    await page.goto(`${origin}/my-learning`);
    await page.locator('[data-learning-chapter="1"]').waitFor();
    const resumeDestination = new URL(await page.locator('.learning-resume-link').getAttribute('href'), page.url());
    assert.equal(resumeDestination.pathname, `/course/${chapterTwo.slug}`);
    assert.equal(resumeDestination.hash, `#${nextAnchor}`, 'The main continue action must resume an actual saved reading position');
    await assertCountBar(page.locator('[data-learning-summary="reading"]'), 'بخش‌های خوانده‌شده', 1, 200);
    assert.equal(await page.evaluate(async () => new Promise((resolve, reject) => {
      const request = indexedDB.open('entrepreneurship-v1', 1);
      request.onerror = () => reject(request.error);
      request.onsuccess = () => {
        const database = request.result;
        const transaction = database.transaction('reading-progress', 'readonly');
        const get = transaction.objectStore('reading-progress').get(2);
        get.onsuccess = () => resolve(get.result?.visitedSectionIds?.length ?? 0);
        get.onerror = () => reject(get.error);
        transaction.oncomplete = () => database.close();
      };
    })), 0, 'Visiting a lesson must not create explicit completion');

    for (const theme of ['light', 'dark']) {
      await page.evaluate(value => localStorage.setItem('theme', value), theme);
      await page.reload();
      await page.locator('[data-learning-chapter="1"]').waitFor();
      for (const width of [320, 390, 768, 1440]) {
        await page.setViewportSize({ width, height: 1000 });
        await noOverflow(page, `${theme} ${width}px progress`);
        for (const control of await page.locator('.learning-resume-link, .learning-chapter-reading-link, .learning-chapter-practice-link').all()) {
          const bounds = await control.boundingBox();
          assert.ok(bounds && bounds.height >= 44 && bounds.width >= 44, 'Progress actions need usable touch targets');
        }
        if (width === 390 || width === 1440) {
          await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
          await screenshot(page, `my-learning-${width}-${theme}`, width === 1440);
          if (width === 390 && screenshotDir) {
            await page.locator('.learning-progress-stage').first().screenshot({ path: path.join(screenshotDir, `my-learning-chapters-${width}-${theme}.png`) });
          }
        }
      }
    }
    assert.deepEqual(errors, [], 'Progress and notice flows must not raise browser runtime errors');
    console.log('PASS separate learning/exercise progress, real continuation and 320/390/768/1440px layouts in both themes');
  } finally {
    await Promise.all(contexts.map(context => context.close().catch(() => {})));
  }
}

module.exports = { testMyLearningExperience };
