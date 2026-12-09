const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const chapter = require('../content/chapters/chapter-01.json');
const references = require('../content/references.json');

/** Reuse the caller's isolated browser page; the caller owns server and browser lifecycle. */
async function testReadingExperience(page, base, screenshotDir) {
  const origin = base.replace(/\/$/, '');
  const chapterUrl = `${origin}/course/chapter-01`;
  if (screenshotDir) fs.mkdirSync(screenshotDir, { recursive: true });

  async function snapshot(name, fullPage = true) {
    if (!screenshotDir) return;
    await page.evaluate(async () => {
      await document.fonts.ready;
      await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    });
    const measureLayout = () => page.evaluate(() => {
      const heights = (element) => ({
        scrollHeight: element.scrollHeight,
        offsetHeight: element.offsetHeight,
        clientHeight: element.clientHeight,
      });
      const footer = document.querySelector('.site-footer')?.getBoundingClientRect();
      return {
        viewport: { width: innerWidth, height: innerHeight, devicePixelRatio },
        body: heights(document.body),
        document: heights(document.documentElement),
        footer: footer ? { x: footer.x, y: footer.y, width: footer.width, height: footer.height, top: footer.top, bottom: footer.bottom } : null,
        scrollY,
      };
    });
    const before = await measureLayout();
    await page.screenshot({ path: path.join(screenshotDir, `${name}.png`), fullPage });
    const after = await measureLayout();
    fs.writeFileSync(path.join(screenshotDir, `${name}.layout.json`), JSON.stringify({ name, fullPage, before, after }, null, 2));
  }
  async function assertFocused(locator, label) {
    const element = await locator.elementHandle();
    assert.ok(element, `${label} must exist`);
    await page.waitForFunction((target) => document.activeElement === target, element);
  }
  async function assertNoOverflow(label) {
    await page.evaluate(async () => { await document.fonts.ready; });
    const widths = await page.evaluate(() => ({ viewport: window.innerWidth, document: document.documentElement.scrollWidth }));
    assert.ok(widths.document <= widths.viewport + 1, `${label} overflows horizontally: ${JSON.stringify(widths)}`);
  }
  async function waitReader(anchor) {
    await page.locator('.chapter-reader[data-reading-ready="true"]').waitFor();
    if (anchor) await page.locator(`#${anchor}`).waitFor({ state: 'visible' });
  }
  async function activeUnit() {
    const units = page.locator('.reader-article [data-reading-unit]:not([hidden])');
    assert.equal(await units.count(), 1, 'Section mode must expose exactly one reading unit');
    return units.getAttribute('data-reading-unit');
  }
  async function waitUnit(id) {
    await page.locator(`.reader-article [data-reading-unit="${id}"]:not([hidden])`).waitFor();
    assert.equal(await activeUnit(), id);
  }
  async function assertNoRawReferences(label) {
    assert.doesNotMatch(await page.locator('body').innerText(), /\[S\d{3}\]/, `${label} must not expose Word source codes`);
  }
  async function readingProgress(remove = false) {
    return page.evaluate(async (removeRecord) => {
      // Do not create an empty version-1 database while checking an untouched browser.
      if (!(await indexedDB.databases()).some((database) => database.name === 'entrepreneurship-v1')) return null;
      return new Promise((resolve, reject) => {
        const open = indexedDB.open('entrepreneurship-v1');
        open.onerror = () => reject(open.error);
        open.onsuccess = () => {
          const database = open.result;
          if (!database.objectStoreNames.contains('reading-progress')) {
            database.close();
            reject(new Error('Reading progress store is missing'));
            return;
          }
          const transaction = database.transaction('reading-progress', removeRecord ? 'readwrite' : 'readonly');
          const store = transaction.objectStore('reading-progress');
          const request = removeRecord ? store.delete(1) : store.get(1);
          let value = null;
          request.onsuccess = () => { value = request.result ?? null; };
          transaction.oncomplete = () => { database.close(); resolve(value); };
          transaction.onerror = () => { database.close(); reject(transaction.error); };
          transaction.onabort = () => { database.close(); reject(transaction.error ?? new Error('Progress transaction aborted')); };
        };
      });
    }, remove);
  }

  try {
    const textContext = await page.context().browser().newContext({ javaScriptEnabled: false, viewport: { width: 1440, height: 1000 } });
    try {
      const textPage = await textContext.newPage();
      await textPage.goto(chapterUrl);
      const article = textPage.locator('.reader-article');
      assert.equal(await article.locator('[data-reading-unit][hidden]').count(), 0, 'Every lesson unit must be readable before JavaScript runs');
      for (const section of chapter.sections) {
        assert.ok(await article.locator(`#${section.id}`).isVisible(), `${section.id} must be accessible without JavaScript`);
      }
      const lastLink = textPage.locator('.reader-desktop-outline .reader-outline-link').last();
      const lastAnchor = await lastLink.getAttribute('href');
      await lastLink.click();
      assert.equal(new URL(textPage.url()).hash, lastAnchor, 'The static table of contents must navigate to real lesson sections');
      assert.ok(await article.locator(lastAnchor).isVisible());
      assert.equal(await textPage.locator('.reader-dock').isVisible(), false, 'Interactive-only navigation must not obscure the static lesson');
    } finally {
      await textContext.close();
    }
    console.log('PASS complete server-rendered lesson and anchor navigation without JavaScript');

    await page.emulateMedia({ colorScheme: 'light', reducedMotion: 'reduce' });
    await page.setViewportSize({ width: 1440, height: 1000 });
    await page.goto(`${origin}/`);
    await page.getByRole('heading', { level: 1 }).waitFor();
    await page.evaluate(() => {
      localStorage.setItem('theme', 'light');
      document.documentElement.setAttribute('data-theme', 'light');
      localStorage.removeItem('learning-location:1');
    });
    // Other regression fixtures, especially saved worksheet answers, remain intact.
    await readingProgress(true);
    await page.getByRole('link', { name: 'شروع از فصل اول', exact: true }).waitFor();
    assert.equal(await page.locator('.discovery-workshop').count(), 0);
    assert.equal(await page.locator('.site-navigation').count(), 1, 'Desktop and mobile must share one navigation list');
    assert.equal(await page.locator('.site-navigation a').count(), 6);
    const homepageExercise = page.locator('.atlas-route-exercise');
    assert.equal(await homepageExercise.count(), 1);
    assert.ok(await homepageExercise.isVisible(), 'The first-chapter exercise must remain visible on desktop');
    assert.equal(await homepageExercise.locator('a').getAttribute('href'), '/workbook/W-01-01');
    await assertNoOverflow('Desktop home');
    await snapshot('home-desktop');

    await page.setViewportSize({ width: 390, height: 844 });
    await page.reload();
    await page.getByRole('heading', { level: 1 }).waitFor();
    await page.getByRole('link', { name: 'شروع از فصل اول', exact: true }).waitFor();
    assert.equal(await page.locator('.discovery-workshop').count(), 0);
    assert.equal(await homepageExercise.isVisible(), false, 'The first-chapter exercise must be hidden on mobile');
    assert.equal(await homepageExercise.evaluate(element => getComputedStyle(element).display), 'none', 'The hidden exercise must not reserve layout space');
    await snapshot('home-mobile');
    const menu = page.getByRole('button', { name: 'باز کردن منوی اصلی', exact: true });
    const mainNav = page.getByRole('navigation', { name: 'ناوبری اصلی', exact: true });
    await menu.focus();
    await menu.press('Enter');
    await mainNav.waitFor({ state: 'visible' });
    await assertFocused(mainNav.locator('a').first(), 'The first mobile navigation link');
    const destinations = [
      { pathname: '/course', label: 'مسیر دوره' },
      { pathname: '/workbook', label: 'دفتر تمرین' },
      { pathname: '/library', label: 'کتابخانه' },
      { pathname: '/my-learning', label: 'پیشرفت من' },
      { pathname: '/memorial', label: 'یادبود' },
      { pathname: '/about', label: 'درباره' },
    ];
    for (const { pathname, label } of destinations) {
      const link = mainNav.getByRole('link', { name: new RegExp(`^${label}`) });
      assert.equal(await link.count(), 1, `${label} must identify one navigation link`);
      assert.ok(await link.isVisible(), `${pathname} must be available in the mobile menu`);
      const href = await link.getAttribute('href');
      assert.ok(href, `${label} must have a destination`);
      const destination = new URL(href, page.url());
      // Next canonicalizes trailing slashes. Verify the actual local destination,
      // rather than requiring a particular spelling of an equivalent href.
      assert.equal(destination.origin, new URL(origin).origin, `${label} must stay on the course site`);
      assert.equal(destination.pathname.replace(/\/+$/, '') || '/', pathname);
      assert.equal(destination.search, '', `${label} must open the unfiltered destination`);
      assert.equal(destination.hash, '', `${label} must open the destination page`);
      const bounds = await link.boundingBox();
      assert.ok(bounds && bounds.height >= 44 && bounds.width >= 44, `${pathname} must have a usable touch target`);
    }
    await page.keyboard.press('Escape');
    await mainNav.waitFor({ state: 'hidden' });
    await assertFocused(menu, 'Mobile menu trigger after Escape');
    await menu.press('Enter');
    const courseLink = mainNav.getByRole('link', { name: /^مسیر دوره/ });
    await courseLink.click();
    await page.waitForURL((url) => url.pathname.replace(/\/$/, '') === '/course');
    await page.locator('.course-map-group').first().waitFor();
    await mainNav.waitFor({ state: 'hidden' });
    await menu.click();
    await mainNav.waitFor({ state: 'visible' });
    assert.equal(await courseLink.getAttribute('aria-current'), 'page');
    await page.keyboard.press('Escape');
    assert.equal(await page.locator('.course-map-chapter').count(), 16, 'All chapters must remain discoverable');
    assert.equal(new Set(await page.locator('.course-map-chapter').evaluateAll((links) => links.map((link) => link.getAttribute('href')))).size, 16);
    await page.locator('.course-map-jumps a[href="#grow"]').click();
    await page.waitForURL((url) => url.hash === '#grow');
    assert.ok(await page.locator('#grow').evaluate((element) => {
      const bounds = element.getBoundingClientRect();
      return bounds.top < innerHeight && bounds.bottom > 64;
    }), 'Course jump links must bring the selected stage into view');
    await page.evaluate(() => window.scrollTo(0, 0));
    await assertNoOverflow('Mobile course map');
    await snapshot('course-mobile');
    console.log('PASS responsive navigation, keyboard dismissal, active course link and chapter discovery');

    await page.locator('#course-search').fill('خلق ارزش');
    await page.getByRole('button', { name: 'جستجو در محتوای دوره', exact: true }).click();
    await page.waitForURL((url) => url.pathname.replace(/\/$/, '') === '/search' && url.searchParams.get('q') === 'خلق ارزش');
    await page.getByRole('searchbox', { name: 'جستجو', exact: true }).waitFor();
    assert.equal(await page.getByRole('searchbox', { name: 'جستجو', exact: true }).inputValue(), 'خلق ارزش');

    await page.goto(`${chapterUrl}#ch01-s6`);
    await waitReader('ch01-s6');
    const definitionUnit = await activeUnit();
    assert.equal(await page.locator('#ch01-s6').evaluate((element) => element.closest('[data-reading-unit]').dataset.readingUnit), definitionUnit);
    const framework = page.locator('#ch01-s6 .learning-framework');
    await framework.waitFor();
    assert.deepEqual((await framework.locator('dt').allTextContents()).map((value) => value.trim()), ['فرصت یا مسئله', 'خلق ارزش', 'اقدام و بسیج منابع', 'عدم‌قطعیت']);
    assert.equal(await framework.locator('dd').count(), 4, 'All four framework prompts must be live text');
    assert.ok(await page.locator('#ch01-s6 .callout-definition .callout-label').filter({ hasText: 'تعریف کاری فصل' }).isVisible());
    await assertNoRawReferences('Chapter section');
    await assertNoOverflow('Mobile chapter');
    await snapshot('chapter-mobile', false);
    await snapshot('chapter-mobile-full');

    const sourceTrigger = page.locator('#ch01-s6 button[data-source-ids*="S001"][data-source-ids*="S002"]').first();
    assert.deepEqual((await sourceTrigger.getAttribute('data-source-ids')).split(',').sort(), ['S001', 'S002'], 'Adjacent references must form one complete source control');
    await sourceTrigger.click();
    const sourceDialog = page.getByRole('dialog', { name: 'منابع این مطلب', exact: true });
    await sourceDialog.waitFor();
    assert.equal(await sourceDialog.locator('[data-reference-id]').count(), 2);
    for (const id of ['S001', 'S002']) {
      const source = references.find((entry) => entry.id === id);
      assert.ok(source, `${id} must exist in the real source catalog`);
      const record = sourceDialog.locator(`[data-reference-id="${id}"]`);
      assert.equal((await record.locator('.source-title').innerText()).trim(), source.title);
      assert.equal(await record.locator('a').getAttribute('href'), source.url);
    }
    await sourceDialog.getByRole('button', { name: 'بستن منابع', exact: true }).focus();
    await page.keyboard.press('Shift+Tab');
    assert.ok(await sourceDialog.evaluate((element) => element.contains(document.activeElement)), 'The source dialog must contain reverse keyboard focus');
    await page.keyboard.press('Tab');
    assert.ok(await sourceDialog.evaluate((element) => element.contains(document.activeElement)), 'The source dialog must contain forward keyboard focus');
    await assertNoOverflow('Mobile source dialog');
    await snapshot('source-mobile', false);
    await page.keyboard.press('Escape');
    await sourceDialog.waitFor({ state: 'hidden' });
    await assertFocused(sourceTrigger, 'Source trigger after Escape');
    console.log('PASS grouped references resolve to real sources and restore keyboard focus');

    const imageTrigger = framework.getByRole('button', { name: 'دیدن تصویر اصلی', exact: true });
    await imageTrigger.click();
    const imageDialog = page.getByRole('dialog', { name: 'چهار عنصر یک فعالیت کارآفرینانه', exact: true });
    await imageDialog.waitFor();
    await page.waitForFunction(() => {
      const image = document.querySelector('.figure-dialog[open] img');
      return image?.complete && image.naturalWidth > 0;
    });
    assert.ok(await imageDialog.getByRole('region', { name: 'تصویر در اندازه اصلی', exact: true }).isVisible());
    await page.keyboard.press('Escape');
    await imageDialog.waitFor({ state: 'hidden' });
    await assertFocused(imageTrigger, 'Image trigger after Escape');

    const outlineTrigger = page.getByRole('button', { name: 'فهرست فصل', exact: true });
    await outlineTrigger.click();
    const outlineDialog = page.getByRole('dialog', { name: 'فهرست فصل ۱', exact: true });
    await outlineDialog.waitFor();
    assert.equal(await outlineDialog.locator('a[aria-current="step"]').count(), 1);
    assert.equal(await outlineDialog.locator('.reader-outline-link').count(), await page.locator('.reader-article [data-reading-unit]').count());
    await page.keyboard.press('Escape');
    await outlineDialog.waitFor({ state: 'hidden' });
    await assertFocused(outlineTrigger, 'Chapter outline trigger after Escape');
    await outlineTrigger.click();
    const firstOutlineLink = outlineDialog.locator('.reader-outline-link').first();
    const firstUnit = (await firstOutlineLink.getAttribute('href')).slice(1);
    await firstOutlineLink.click();
    await outlineDialog.waitFor({ state: 'hidden' });
    await waitUnit(firstUnit);
    assert.equal(new URL(page.url()).hash, `#${firstUnit}`);
    console.log('PASS native figure zoom and mobile chapter outline');

    await page.goto(`${chapterUrl}#ch01-s6`);
    await waitReader('ch01-s6');
    const unitIds = await page.locator('.reader-article [data-reading-unit]').evaluateAll((elements) => elements.map((element) => element.dataset.readingUnit));
    const nextUnit = unitIds[unitIds.indexOf(definitionUnit) + 1];
    assert.ok(nextUnit, 'The definition lesson must have a next unit');
    const dock = page.getByRole('navigation', { name: 'جابه‌جایی بین بخش‌ها', exact: true });
    await dock.getByRole('button', { name: 'بخش بعدی', exact: true }).click();
    await waitUnit(nextUnit);
    assert.equal(new URL(page.url()).hash, `#${nextUnit}`);
    await dock.getByRole('button', { name: 'بخش قبلی', exact: true }).click();
    await waitUnit(definitionUnit);
    await page.goBack();
    await waitUnit(nextUnit);
    await page.goBack();
    await waitUnit(definitionUnit);

    // A same-unit subsection change must still scroll and focus after hashchange.
    await page.evaluate(() => { window.location.hash = 'ch01-s6-2'; });
    await page.waitForURL((url) => url.hash === '#ch01-s6-2');
    await page.locator('#ch01-s6-2').waitFor({ state: 'visible' });
    await assertFocused(page.locator('#ch01-s6-2'), 'Deep-linked subsection');
    assert.equal(await activeUnit(), definitionUnit);

    await page.evaluate(() => localStorage.setItem('learning-location:1', 'ch01-s13-2'));
    await page.goto(`${origin}/course`);
    await page.goto(chapterUrl);
    await waitReader('ch01-s13-2');
    await page.waitForURL((url) => url.hash === '#ch01-s13-2');
    await page.evaluate(() => localStorage.setItem('learning-location:1', 'ch01-s4'));
    await page.goto(`${origin}/course`);
    await page.goto(`${chapterUrl}#ch01-s6-2`);
    await waitReader('ch01-s6-2');
    await assertFocused(page.locator('#ch01-s6-2'), 'Explicit subsection overriding saved location');
    assert.equal(await activeUnit(), definitionUnit);
    assert.equal(await page.evaluate(() => localStorage.getItem('learning-location:1')), 'ch01-s6-2');
    console.log('PASS next/previous, browser Back, subsection links and saved-location precedence');

    await page.getByRole('button', { name: 'نمایش کل فصل', exact: true }).click();
    await page.waitForURL((url) => url.searchParams.get('view') === 'all');
    await page.locator(`.reader-article [data-reading-unit="${unitIds.at(-1)}"]`).waitFor({ state: 'visible' });
    assert.equal(await page.locator('.reader-article [data-reading-unit]:not([hidden])').count(), unitIds.length);
    for (const section of chapter.sections) assert.ok(await page.locator(`#${section.id}`).isVisible(), `${section.id} must remain available in whole-chapter view`);
    assert.equal(await page.locator('#ch01-s20-1').evaluate((element) => element.open), false, 'Assessment answers must stay behind a disclosure');
    await assertNoRawReferences('Whole chapter');
    await page.getByRole('button', { name: 'مطالعه بخش‌به‌بخش', exact: true }).click();
    await waitUnit(definitionUnit);
    assert.equal(new URL(page.url()).searchParams.has('view'), false);
    assert.deepEqual((await readingProgress())?.visitedSectionIds ?? [], [], 'Reading, scrolling and switching display modes must not mark lessons complete');

    const completedSections = await page.locator(`.reader-article [data-reading-unit="${definitionUnit}"]`).evaluate((element) => Array.from(element.children).map((child) => child.id).filter(Boolean));
    assert.ok(completedSections.length > 0);
    await page.getByRole('button', { name: 'خواندم؛ ادامه می‌دهم', exact: true }).click();
    await waitUnit(nextUnit);
    const savedProgress = await readingProgress();
    assert.deepEqual([...savedProgress.visitedSectionIds].sort(), [...completedSections].sort(), 'Explicit completion must persist only the selected unit');
    assert.equal(savedProgress.totalSections, chapter.sections.length);
    await page.reload();
    await waitReader();
    await page.goto(`${chapterUrl}#ch01-s6`);
    await waitReader('ch01-s6');
    await page.getByText('این بخش را خوانده‌اید.', { exact: true }).waitFor();
    assert.ok(Number(await page.getByRole('progressbar', { name: 'بخش‌های خوانده‌شده', exact: true }).getAttribute('aria-valuenow')) >= 1);
    console.log('PASS whole-chapter access, intentional completion and IndexedDB persistence');

    for (const viewport of [{ width: 360, height: 800 }, { width: 390, height: 844 }, { width: 1440, height: 1000 }]) {
      await page.setViewportSize(viewport);
      for (const route of ['/', '/course', '/course/chapter-01#ch01-s6']) {
        await page.goto(`${origin}${route}`);
        if (route.includes('chapter-01')) await waitReader('ch01-s6');
        else await page.getByRole('heading', { level: 1 }).waitFor();
        await assertNoOverflow(`${viewport.width}px ${route}`);
      }
    }
    await snapshot('chapter-desktop', false);
    assert.ok(await page.getByRole('navigation', { name: 'بخش‌های مطالعه', exact: true }).isVisible());
    assert.equal(await page.getByRole('button', { name: 'فهرست فصل', exact: true }).isVisible(), false);
    await page.setViewportSize({ width: 390, height: 844 });
    const lightBackground = await page.locator('body').evaluate((element) => getComputedStyle(element).backgroundColor);
    await page.getByRole('button', { name: 'تغییر به حالت تاریک', exact: true }).click();
    await page.waitForFunction(() => document.documentElement.dataset.theme === 'dark');
    await page.waitForFunction((previousColor) => getComputedStyle(document.body).backgroundColor !== previousColor, lightBackground);
    const darkBackground = await page.locator('body').evaluate((element) => getComputedStyle(element).backgroundColor);
    assert.notEqual(darkBackground, lightBackground, 'Dark mode must change the reading surface');
    await page.reload();
    await waitReader('ch01-s6');
    assert.equal(await page.locator('html').getAttribute('data-theme'), 'dark', 'Theme preference must survive reload');
    await assertNoOverflow('Dark mobile chapter');
    await snapshot('chapter-mobile-dark', false);
    await page.getByRole('button', { name: 'تغییر به حالت روشن', exact: true }).click();
    await page.waitForFunction(() => document.documentElement.dataset.theme === 'light');
    console.log('PASS mobile/desktop overflow checks, responsive outline and persistent dark mode');

    // Chapter 2 reproduces the reported mobile layout in both reading modes and themes.
    async function assertMobileReaderGeometry(label) {
      await page.evaluate(async () => { await document.fonts.ready; });
      const geometry = await page.evaluate(() => {
        const rect = (selector) => document.querySelector(selector).getBoundingClientRect();
        const card = rect('.reader-content-column');
        const article = rect('.reader-article');
        const heading = rect('.reader-unit-heading');
        const header = rect('.site-header');
        const toolbar = rect('.reader-toolbar');
        const dock = rect('.reader-dock');
        const controls = Array.from(document.querySelectorAll('.reader-toolbar button, .reader-dock button, .reader-dock a')).map(element => {
          const box = element.getBoundingClientRect();
          return { left: box.left, right: box.right, height: box.height, width: box.width };
        });
        return {
          leftGutter: article.left - card.left, rightGutter: card.right - article.right,
          headingLeftGutter: heading.left - card.left, headingRightGutter: card.right - heading.right,
          headerBottom: header.bottom, toolbarTop: toolbar.top, toolbarBottom: toolbar.bottom,
          dockTop: dock.top, dockBottom: dock.bottom, dockLeft: dock.left, dockRight: dock.right,
          viewportWidth: innerWidth, viewportHeight: innerHeight, controls,
          dockPosition: getComputedStyle(document.querySelector('.reader-dock')).position,
        };
      });
      const message = label + ': ' + JSON.stringify(geometry);
      for (const gutter of [geometry.leftGutter, geometry.rightGutter, geometry.headingLeftGutter, geometry.headingRightGutter]) {
        assert.ok(gutter >= 11.5, 'Reader must have comfortable inline padding: ' + message);
      }
      assert.ok(geometry.toolbarTop >= geometry.headerBottom - 1, 'Toolbar must not overlap the site header: ' + message);
      assert.ok(geometry.dockTop > geometry.toolbarBottom, 'Reader controls must leave a reading area: ' + message);
      assert.equal(geometry.dockPosition, 'sticky', 'Mobile dock must be scoped to the reader');
      assert.ok(Math.abs(geometry.dockBottom - geometry.viewportHeight) <= 1, 'Dock must remain reachable during reading: ' + message);
      assert.ok(geometry.dockLeft >= -1 && geometry.dockRight <= geometry.viewportWidth + 1, 'Dock must fit the screen: ' + message);
      assert.ok(geometry.controls.every(box => box.height >= 44 && box.width >= 44 && box.left >= -1 && box.right <= geometry.viewportWidth + 1), 'Navigation controls must fit and remain touchable: ' + message);
      await assertNoOverflow(label);
    }
    async function assertChapterExtraReachable(selector) {
      const control = page.locator(selector);
      await control.evaluate(element => element.scrollIntoView({ block: 'center', behavior: 'instant' }));
      assert.ok(await control.evaluate(element => {
        const box = element.getBoundingClientRect();
        const hit = document.elementFromPoint(box.left + box.width / 2, box.top + box.height / 2);
        return hit === element || element.contains(hit);
      }), selector + ' must not be obscured by reader navigation');
    }

    for (const theme of ['light', 'dark']) {
      await page.evaluate(value => {
        localStorage.setItem('theme', value);
        document.documentElement.setAttribute('data-theme', value);
      }, theme);
      for (const viewport of [{ width: 320, height: 640 }, { width: 360, height: 800 }, { width: 390, height: 844 }]) {
        await page.setViewportSize(viewport);
        await page.goto(origin + '/course/chapter-02#ch02-s10');
        await waitReader('ch02-s10');
        const anchor = page.locator('#ch02-s10');
        await assertFocused(anchor, 'Chapter 2 deep link');
        await anchor.evaluate(element => element.scrollIntoView({ block: 'start', behavior: 'instant' }));
        await assertMobileReaderGeometry(theme + ' ' + viewport.width + 'px section mode');
        assert.ok(await anchor.evaluate(element => element.getBoundingClientRect().top >= document.querySelector('.reader-toolbar').getBoundingClientRect().bottom - 1), 'Deep link must not be hidden behind the toolbar');

        await page.getByRole('button', { name: 'نمایش کل فصل', exact: true }).click();
        await page.waitForURL(url => url.searchParams.get('view') === 'all');
        await page.waitForFunction(() => document.querySelectorAll('.reader-article [data-reading-unit][hidden]').length === 0);
        await anchor.evaluate(element => element.scrollIntoView({ block: 'start', behavior: 'instant' }));
        await assertMobileReaderGeometry(theme + ' ' + viewport.width + 'px whole chapter');
        await page.getByRole('button', { name: 'مطالعه بخش‌به‌بخش', exact: true }).click();
        await page.waitForURL(url => !url.searchParams.has('view'));
        await page.waitForFunction(() => document.querySelectorAll('.reader-article [data-reading-unit]:not([hidden])').length === 1);

        for (const id of ['chapter-worksheets', 'chapter-sources']) {
          const summary = page.locator('#' + id + ' > summary');
          await assertChapterExtraReachable('#' + id + ' > summary');
          await summary.click();
          assert.equal(await page.locator('#' + id).evaluate(element => element.open), true, id + ' must open');
          await summary.click();
        }
        await assertChapterExtraReachable('.chapter-page > nav[aria-label="ناوبری فصل‌ها"] > a:first-of-type');
      }
    }
    await page.evaluate(() => { localStorage.setItem('theme', 'light'); document.documentElement.setAttribute('data-theme', 'light'); });
    console.log('PASS inset mobile chapter layout, scoped sticky navigation, both themes and chapter extras at 320/360/390px');

  } catch (error) {
    if (screenshotDir) {
      await page.screenshot({ path: path.join(screenshotDir, 'reading-failure.png'), fullPage: true }).catch(() => {});
      fs.writeFileSync(path.join(screenshotDir, 'reading-failure.html'), await page.content().catch(() => ''));
    }
    throw error;
  }
}

module.exports = { testReadingExperience };
