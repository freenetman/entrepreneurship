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
    await page.evaluate(async () => {
      await document.fonts.ready;
      await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    });
    const widths = await page.evaluate(() => ({ viewport: window.innerWidth, document: document.documentElement.scrollWidth }));
    assert.ok(widths.document <= widths.viewport + 1, `${label} overflows horizontally: ${JSON.stringify(widths)}`);
  }
  const stageIds = ['discover', 'market', 'resources', 'grow'];
  const navigationDestinations = [
    { pathname: '/', label: 'خانه' },
    { pathname: '/my-learning', label: 'مسیر من' },
    { pathname: '/workbook', label: 'دفتر تمرین' },
    { pathname: '/library', label: 'کتابخانه' },
    { pathname: '/hamrah', label: 'همراه!' },
    { pathname: '/about', label: 'درباره' },
  ];
  async function assertNavigationOrder(targetPage, label, layout) {
    const links = targetPage.locator('.site-navigation a');
    assert.deepEqual(await links.evaluateAll(elements => elements.map(element => ({
      pathname: element.getAttribute('href'), label: element.querySelector('span').textContent.trim(),
    }))), navigationDestinations, `${label} must expose the requested navigation order`);
    const boxes = await links.evaluateAll(elements => elements.map(element => {
      const { x, y, width, height } = element.getBoundingClientRect();
      return { x, y, width, height };
    }));
    for (let index = 1; index < boxes.length; index++) {
      const previous = boxes[index - 1];
      const current = boxes[index];
      if (layout === 'desktop') {
        assert.ok(current.x + current.width <= previous.x + 1 && Math.abs(current.y - previous.y) <= 1,
          `${label}: navigation must run right-to-left on desktop`);
      } else {
        assert.ok(current.y >= previous.y + previous.height - 1 && Math.abs(current.x - previous.x) <= 1,
          `${label}: navigation must run top-to-bottom on mobile`);
      }
    }
  }
  async function assertHomeTimeline(targetPage, label) {
    const timeline = targetPage.locator('#learning-path .learning-atlas--timeline');
    assert.equal(await timeline.count(), 1, `${label} must have one course timeline on home`);
    assert.equal(await timeline.locator('details').count(), 4, `${label} must group the course into four panels`);
    assert.equal(await timeline.locator('details[open]').count(), 0, `${label}: all stages must start collapsed`);
    assert.deepEqual(await timeline.locator('.learning-stage').evaluateAll(elements => elements.map(element => element.id)), stageIds, `${label} must retain the four stages in order`);
    assert.equal(await timeline.locator('.learning-stage-milestone svg').count(), 4, `${label} must identify each stage with its shared icon`);
    const chapterLinks = timeline.locator('a[href^="/course/chapter-"]');
    const destinations = await chapterLinks.evaluateAll(elements => elements.map(element => element.getAttribute('href')));
    assert.deepEqual(destinations, Array.from({ length: 16 }, (_, index) => `/course/chapter-${String(index + 1).padStart(2, '0')}`), `${label}: all 16 chapter links must remain in the server HTML in reading order`);
    assert.equal(new Set(destinations).size, 16, `${label} must list each chapter only once`);
    assert.ok((await chapterLinks.allTextContents()).every(text => /[آ-ی]/.test(text)), `${label} links need meaningful chapter names`);
    const fa = number => String(number).replace(/\d/g, digit => '۰۱۲۳۴۵۶۷۸۹'[Number(digit)]);
    assert.deepEqual(await timeline.locator('.learning-chapter-number').allTextContents(), Array.from({ length: 16 }, (_, index) => `فصل ${fa(index + 1)}`), `${label} must retain accessible chapter numbers`);
    for (const stage of stageIds) {
      const panel = timeline.locator(`#${stage}`);
      assert.equal(await panel.locator('.learning-chapter-link').count(), 4);
      assert.equal(await panel.locator('.learning-chapter-meta').count(), 4, `${label} must retain reading and practice information`);
      assert.ok(await panel.locator('summary').isVisible(), `${label} stage summaries must be visible while collapsed`);
    }
    assert.equal(await targetPage.locator('.learning-home-card, .course-map-header').count(), 0, `${label} must not retain the old landing layouts`);
    assert.equal(await targetPage.locator('a[href="/course"]').count(), 0, `${label} must link directly to the new destinations`);
    assert.equal(await targetPage.getByRole('link', { name: 'جزییات مسیر یادگیری', exact: true }).count(), 0);
    const aboutLink = targetPage.getByRole('link', { name: 'درباره این مجموعه', exact: true });
    assert.equal(await aboutLink.getAttribute('href'), '/about');
    assert.ok(await aboutLink.isVisible());
    const practiceLink = targetPage.locator('.atlas-route-action').getByRole('link', { name: 'دفتر تمرین', exact: true });
    assert.equal(await practiceLink.getAttribute('href'), '/workbook');
    assert.ok(await practiceLink.isVisible());
    assert.deepEqual(await targetPage.locator('.atlas-route-action a').evaluateAll(elements => elements.map(element => element.getAttribute('href'))), ['/about', '/workbook'], `${label} must offer About then workbook in reading order`);
  }
  async function assertTimelineLayout(targetPage, label) {
    await targetPage.evaluate(() => document.fonts.ready);
    const timeline = await targetPage.locator('.learning-stages').evaluate(element => {
      const bounds = node => { const { x, y, width, height } = node.getBoundingClientRect(); return { x, y, width, height }; };
      return {
        milestones: Array.from(element.querySelectorAll('.learning-stage-milestone')).map(bounds),
        connectors: Array.from(element.children).slice(0, -1).map(item => ({ width: getComputedStyle(item, '::before').width, height: getComputedStyle(item, '::before').height })),
        chapters: Array.from(element.querySelectorAll('details[open] .learning-chapter-number')).map(bounds),
      };
    });
    assert.equal(timeline.milestones.length, 4);
    for (let index = 1; index < timeline.milestones.length; index++) {
      const previous = timeline.milestones[index - 1];
      const current = timeline.milestones[index];
      assert.ok(Math.abs(current.x - previous.x) <= 1 && current.y >= previous.y + previous.height, `${label}: stage milestones must form one vertical line`);
    }
    assert.ok(timeline.connectors.every(connector => parseFloat(connector.width) >= 1 && parseFloat(connector.height) > 0), `${label}: successive stages need a continuous visible spine`);
    for (let index = 1; index < timeline.chapters.length; index++) {
      const previous = timeline.chapters[index - 1];
      const current = timeline.chapters[index];
      assert.ok(Math.abs(current.x - previous.x) <= 1 && current.y >= previous.y + previous.height, `${label}: chapter numbers must follow a vertical rail inside their stage`);
    }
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
      await textPage.bringToFront();
      await textPage.goto(chapterUrl);
      assert.match(await textPage.locator('.chapter-eyebrow').innerText(), new RegExp(String(chapter.estimatedReadMinutes).replace(/\d/g, digit => '۰۱۲۳۴۵۶۷۸۹'[Number(digit)]) + ' دقیقه مطالعه'), 'Chapter hero must use the same reading estimate as the course index');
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

      await textPage.goto(origin + '/');
      await assertHomeTimeline(textPage, 'No-JavaScript home');
      await assertNavigationOrder(textPage, 'No-JavaScript desktop home', 'desktop');
      await textPage.goto(origin + '/course#grow');
      await textPage.waitForURL(url => url.pathname === '/' && url.hash === '#grow');
      const linkedPanel = textPage.locator('.learning-atlas #grow');
      assert.equal(await textPage.locator('html').evaluate(element => getComputedStyle(element).scrollBehavior), 'auto', 'Stage fragment navigation must not animate the document scroll');
      await textPage.evaluate(() => document.fonts.ready);
      const linkedSummary = linkedPanel.locator('summary');
      await linkedSummary.scrollIntoViewIfNeeded();
      if (!(await linkedPanel.evaluate(element => element.open))) await linkedSummary.click();
      assert.equal(await linkedPanel.evaluate(element => element.open), true, 'Native disclosure must open on a normal click without JavaScript');
      assert.ok(await linkedPanel.locator('a').first().isVisible(), 'The redirected stage must be reachable without JavaScript');
      await textPage.goto(origin + '/course');
      await textPage.waitForURL(url => url.pathname === '/' && !url.hash);
      await assertHomeTimeline(textPage, 'No-JavaScript legacy landing redirect');
      await assertTimelineLayout(textPage, 'No-JavaScript home');
      for (const stage of stageIds) {
        const panel = textPage.locator(`.learning-atlas #${stage}`);
        if (!(await panel.evaluate(element => element.open))) await panel.locator('summary').click();
        const links = panel.locator('a[href^="/course/chapter-"]');
        assert.equal(await links.count(), 4);
        for (const link of await links.all()) assert.ok(await link.isVisible(), 'Chapter links must be reachable through native disclosures without JavaScript');
      }
      await textPage.locator('.learning-atlas #grow a[href="/course/chapter-16"]').click();
      await textPage.waitForURL(url => url.pathname === '/course/chapter-16');
      await textPage.getByRole('heading', { level: 1 }).waitFor();
      assert.equal(await textPage.locator('.chapter-outcome p').innerText(), 'برنامه کسب‌وکار قابل دفاع');
      const finalDecision = textPage.locator('#ch16-s36');
      assert.doesNotMatch(await finalDecision.innerText(), /\.{5,}/, 'The final decision should not display printed dotted response lines');
      const decisionLink = finalDecision.locator('a[href="/workbook/W-16-21"]');
      await decisionLink.click();
      await textPage.waitForURL(url => url.pathname === '/workbook/W-16-21');
      assert.match(await textPage.getByRole('heading', { level: 1 }).innerText(), /تصمیم ۹۰روزه بعد از دوره/);
    } finally {
      await textContext.close();
      await page.bringToFront();
    }
    console.log('PASS server-rendered lessons, chapter panels and navigation without JavaScript');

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
    await page.getByRole('link', { name: 'شروع فصل ۱', exact: true }).waitFor();
    assert.equal(await page.locator('.discovery-workshop').count(), 0);
    assert.equal(await page.locator('.site-navigation').count(), 1, 'Desktop and mobile must share one navigation list');
    assert.equal(await page.locator('.site-navigation a').count(), navigationDestinations.length, 'Navigation must include the companion section');
    assert.equal(await page.locator('.atlas-route-exercise').count(), 0, 'The removed first exercise must not remain in the page');
    assert.equal(await page.locator('main a[href="/workbook/W-01-01"]').count(), 0);
    assert.equal(await page.locator('.atlas-learning-tools').count(), 0, 'The duplicate course navigation block must be removed');
    assert.equal(await page.locator('main a[href="/course"]').count(), 0, 'Home must not link to the removed course landing');
    assert.equal(await page.locator('.atlas-hero .discovery-actions a').count(), 2, 'The hero must offer exactly two learning entry points');
    assert.equal(await page.locator('.atlas-hero').getByRole('link', { name: 'شروع فصل ۱', exact: true }).getAttribute('href'), '/course/chapter-01');
    const companionAction = page.locator('.atlas-hero').getByRole('link', { name: 'یادگیری با همراه!', exact: true });
    assert.equal(await companionAction.getAttribute('href'), '/hamrah');
    assert.match(await companionAction.getAttribute('class'), /discovery-button-secondary/);
    assert.equal(await page.locator('.atlas-hero a[href="/my-learning"]').count(), 0, 'The hero must not duplicate the progress navigation');
    assert.match(await page.locator('.atlas-hero .discovery-intro').innerText(), /همراه با مثال و تمرین\. بدون نیاز به ثبت‌نام\.$/);
    assert.equal(await page.locator('.atlas-access-note').count(), 0);
    assert.equal(await page.locator('#route-title').innerText(), 'مسیر یادگیری با ۴ گام در ۱۶ فصل!');
    assert.equal(await page.locator('.site-navigation a[aria-current="page"]').count(), 1);
    assert.equal(await page.locator('.site-navigation a[href="/"]').getAttribute('aria-current'), 'page');
    assert.equal(await page.locator('.site-navigation a[href="/course"]').count(), 0, 'The removed course landing must not remain in navigation');
    assert.equal(await page.locator('.site-navigation a[href="/about"]').count(), 1);
    assert.equal(await page.locator('.site-navigation a[href^="/memorial"]').count(), 0);
    assert.equal(await page.locator('.site-footer a[href="/library#glossary"]').count(), 0);
    assert.equal(await page.locator('.site-footer a[href^="/memorial"]').count(), 1);
    assert.equal(await page.locator('.site-footer a[href="/about"]').count(), 1, 'About remains reachable in the footer');
    assert.equal(await page.locator('.site-footer a[href*="github.com"]').count(), 0, 'The footer must not contain the removed repository link');
    await assertHomeTimeline(page, 'Desktop home');
    await assertTimelineLayout(page, 'Desktop home');
    await assertNavigationOrder(page, 'Desktop home', 'desktop');
    await assertNoOverflow('Desktop home');
    await snapshot('home-desktop');
    await page.locator('.atlas-route-action').getByRole('link', { name: 'دفتر تمرین', exact: true }).press('Enter');
    await page.waitForURL(url => url.pathname === '/workbook' && !url.hash);
    await page.getByRole('heading', { level: 1 }).waitFor();
    await page.goto(`${origin}/course#grow`);
    await page.waitForURL(url => url.pathname === '/' && url.hash === '#grow');
    await page.waitForFunction(() => document.querySelector('.learning-atlas #grow')?.open);
    assert.ok(await page.locator('.learning-atlas #grow a').first().isVisible(), 'A stage deep link must open the corresponding course stage');
    await page.goto(`${origin}/`);

    await page.setViewportSize({ width: 390, height: 844 });
    await page.reload();
    await page.getByRole('heading', { level: 1 }).waitFor();
    await page.getByRole('link', { name: 'شروع فصل ۱', exact: true }).waitFor();
    assert.ok(await page.locator('.atlas-hero-art').isVisible(), 'Mobile hero must retain its decorative landscape');
    assert.match(await page.locator('.atlas-hero').evaluate(element => getComputedStyle(element, '::after').backgroundImage), /linear-gradient/, 'Mobile hero needs a readability gradient above its landscape');
    assert.equal(await page.locator('.discovery-workshop').count(), 0);
    assert.equal(await page.locator('.atlas-route-exercise').count(), 0, 'The first exercise must be removed on mobile as well');
    await assertHomeTimeline(page, 'Mobile home');
    await assertTimelineLayout(page, 'Mobile home');
    await snapshot('home-mobile');
    const mobileCompanionAction = page.locator('.atlas-hero').getByRole('link', { name: 'یادگیری با همراه!', exact: true });
    await mobileCompanionAction.click();
    await page.waitForURL(url => url.pathname.replace(/\/$/, '') === '/hamrah');
    await page.getByRole('heading', { name: 'همراه!', exact: true }).waitFor();
    await page.goto(`${origin}/`);
    await page.getByRole('link', { name: 'شروع فصل ۱', exact: true }).waitFor();
    const menu = page.getByRole('button', { name: 'باز کردن منوی اصلی', exact: true });
    const mainNav = page.getByRole('navigation', { name: 'ناوبری اصلی', exact: true });
    await menu.focus();
    await menu.press('Enter');
    await mainNav.waitFor({ state: 'visible' });
    await assertFocused(mainNav.locator('a').first(), 'The first mobile navigation link');
    await assertNavigationOrder(page, 'Mobile home', 'mobile');
    for (const { pathname, label } of navigationDestinations) {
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
    const myPathLink = mainNav.getByRole('link', { name: /^مسیر من/ });
    await myPathLink.click();
    await page.waitForURL((url) => url.pathname === '/my-learning');
    await page.getByRole('heading', { name: 'مسیر من', exact: true }).waitFor();
    await mainNav.waitFor({ state: 'hidden' });
    await menu.click();
    await mainNav.waitFor({ state: 'visible' });
    assert.equal(await myPathLink.getAttribute('aria-current'), 'page');
    assert.equal(await mainNav.locator('a[href="/"]').getAttribute('aria-current'), null, 'Home must not stay active on other pages');
    assert.equal(await mainNav.locator('a[aria-current="page"]').count(), 1);
    await page.keyboard.press('Escape');
    await page.goto(`${origin}/`);
    await assertHomeTimeline(page, 'Mobile timeline after returning home');
    assert.equal(await page.locator('.course-map-groups, .atlas-chapter-links').count(), 0, 'The old repeated map and chapter listing must not remain');
    const discoverPanel = page.locator('.learning-atlas #discover');
    await discoverPanel.locator('summary').focus();
    await page.keyboard.press('Enter');
    await page.waitForFunction(() => document.querySelector('.learning-atlas #discover').open);
    const marketPanel = page.locator('.learning-atlas #market');
    await marketPanel.locator('summary').focus();
    await page.keyboard.press('Enter');
    await page.waitForFunction(() => document.querySelector('.learning-atlas #market').open);
    assert.equal(await discoverPanel.evaluate(element => element.open), false, 'Opening another stage should keep the outline compact');
    assert.equal(await page.locator('.learning-atlas details[open]').count(), 1);
    assert.ok(await marketPanel.locator('a').first().isVisible());
    await page.keyboard.press('Space');
    await page.waitForFunction(() => !document.querySelector('.learning-atlas #market').open);
    assert.equal(await page.locator('.learning-atlas details[open]').count(), 0, 'Keyboard controls must allow collapsing every stage again');

    await page.goto(`${origin}/course#grow`);
    await page.waitForURL(url => url.pathname === '/' && url.hash === '#grow');
    await page.waitForFunction(() => document.querySelector('.learning-atlas #grow')?.open);
    assert.ok(await page.locator('#grow').evaluate((element) => {
      const bounds = element.getBoundingClientRect();
      return bounds.top < innerHeight && bounds.bottom > 64;
    }), 'An existing course deep link must open and reveal its stage');
    await page.evaluate(() => { location.hash = 'resources'; });
    await page.waitForFunction(() => document.querySelector('.learning-atlas #resources')?.open);
    assert.ok(await page.locator('#resources a').first().isVisible(), 'Hash changes must reveal chapter links in a collapsed stage');
    await page.evaluate(() => window.scrollTo(0, 0));
    await assertNoOverflow('Mobile home timeline');
    await snapshot('home-mobile-expanded');
    console.log('PASS clear navigation, keyboard disclosures, preserved stage deep links and chapter discovery');

    await page.getByRole('link', { name: 'جستجو در دوره', exact: true }).click();
    await page.waitForURL(url => url.pathname === '/search');
    await page.getByRole('searchbox', { name: 'جستجو', exact: true }).fill('خلق ارزش');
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
    await page.goto(`${origin}/`);
    await page.goto(chapterUrl);
    await waitReader('ch01-s13-2');
    await page.waitForURL((url) => url.hash === '#ch01-s13-2');
    await page.evaluate(() => localStorage.setItem('learning-location:1', 'ch01-s4'));
    await page.goto(`${origin}/`);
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
    assert.equal(await page.locator('.reader-unit-duration').innerText(), String(chapter.estimatedReadMinutes).replace(/\d/g, digit => '۰۱۲۳۴۵۶۷۸۹'[Number(digit)]) + ' دقیقه', 'Whole-chapter view must retain the same reading estimate as the chapter hero and course index');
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

    for (const theme of ['light', 'dark']) {
      await page.evaluate(value => localStorage.setItem('theme', value), theme);
      await page.mouse.move(0, 0);
      await page.goto(`${origin}/`);
      await page.getByRole('heading', { level: 1 }).waitFor();
      assert.equal(await page.locator('html').getAttribute('data-theme'), theme);
      await assertHomeTimeline(page, `${theme} home`);
      const stagePalette = await page.locator('.learning-stage').evaluateAll(stages => Object.fromEntries(stages.map(stage => [stage.dataset.learningStage, {
        accent: getComputedStyle(stage.querySelector('.learning-stage-step')).color,
        tint: getComputedStyle(stage.querySelector('.learning-stage-summary')).backgroundColor,
      }])));
      assert.equal(new Set(Object.values(stagePalette).map(stage => stage.accent)).size, 4, 'Each stage needs a distinct accent');
      for (const width of [320, 390, 768, 1440]) {
        await page.setViewportSize({ width, height: 900 });
        await assertNoOverflow(`${theme} ${width}px closed home timeline`);
        await assertTimelineLayout(page, `${theme} ${width}px closed home timeline`);
        await page.locator('.learning-atlas #grow > summary').click();
        assert.ok(await page.locator('.learning-atlas #grow a').first().isVisible());
        await assertNoOverflow(`${theme} ${width}px expanded home timeline`);
        await assertTimelineLayout(page, `${theme} ${width}px expanded home timeline`);
        for (const control of await page.locator('.atlas-route-action a, .atlas-hero .discovery-actions a, .learning-atlas summary, .learning-atlas details[open] a').all()) {
          const bounds = await control.boundingBox();
          assert.ok(bounds && bounds.height >= 44 && bounds.width >= 44, 'Stage summaries and chapter links must retain usable touch targets');
        }
        if (width === 320 || width === 1440) {
          await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
          await snapshot(`home-${width}-${theme}`);
        }
        await page.locator('.learning-atlas #grow > summary').click();
        assert.equal(await page.locator('.learning-atlas details[open]').count(), 0);
      }
      for (const [index, stage] of stageIds.entries()) {
        await page.goto(`${origin}/course/chapter-${String(index * 4 + 1).padStart(2, '0')}`);
        const route = page.locator(`.chapter-route[data-learning-stage="${stage}"]`);
        await route.waitFor();
        const colors = await route.evaluate(element => ({
          label: getComputedStyle(element.querySelector('.chapter-route-context a')).color,
          current: getComputedStyle(element.querySelector('[aria-current="page"] .chapter-route-number')).backgroundColor,
          other: getComputedStyle(element.querySelector('a:not([aria-current]) .chapter-route-number')).backgroundColor,
        }));
        assert.deepEqual(colors, { label: stagePalette[stage].accent, current: stagePalette[stage].accent, other: stagePalette[stage].tint }, `${theme}: ${stage} chapter timeline must retain its stage identity`);
        if (stage === 'grow') {
          await page.locator('.chapter-reader[data-reading-ready="true"]').waitFor();
          await page.evaluate(async () => {
            await document.fonts.ready;
            await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
            window.scrollTo({ top: 0, behavior: 'instant' });
          });
          await snapshot(`chapter-stage-${stage}-${theme}`, false);
        }
      }
    }
    await page.evaluate(() => { localStorage.setItem('theme', 'light'); document.documentElement.setAttribute('data-theme', 'light'); });
    console.log('PASS collapsed/expanded home timeline at 320/390/768/1440px in both themes');

    for (const viewport of [{ width: 360, height: 800 }, { width: 390, height: 844 }, { width: 1440, height: 1000 }]) {
      await page.setViewportSize(viewport);
      await page.goto(`${chapterUrl}#ch01-s6`);
      await waitReader('ch01-s6');
      await assertNoOverflow(`${viewport.width}px chapter`);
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
      // Let the reader finish its scheduled mode-change anchor scroll first.
      await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
      const control = page.locator(selector);
      await control.evaluate(async element => {
        element.scrollIntoView({ block: 'center', behavior: 'instant' });
        await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
      });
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
