const assert = require('node:assert/strict');

/** Use a separate context so saved reading positions and prompt state do not leak to other checks. */
async function testReaderDockBoundary(page, base) {
  const browser = page.context().browser();
  assert.ok(browser, 'The reader boundary check needs the caller\'s browser');
  const context = await browser.newContext();
  await context.addInitScript(() => {
    localStorage.setItem('entrepreneurship:install-prompt-seen:v1', '1');
    localStorage.setItem('entrepreneurship:analytics-consent:v1', 'denied');
  });
  const target = await context.newPage();
  const errors = [];
  target.on('pageerror', error => errors.push(error.message));
  const origin = base.replace(/\/$/, '');

  async function settleLayout() {
    await target.evaluate(async () => {
      await document.fonts.ready;
      await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    });
  }

  async function assertBoundary(label, reading = false) {
    await settleLayout();
    const geometry = await target.evaluate(() => {
      const rect = selector => {
        const element = document.querySelector(selector);
        if (!element) throw new Error('Missing reader boundary element: ' + selector);
        const { top, right, bottom, left, width, height } = element.getBoundingClientRect();
        return { top, right, bottom, left, width, height };
      };
      return {
        dock: rect('.reader-dock'), reader: rect('.chapter-reader'),
        workbook: rect('#chapter-worksheets'), footer: rect('.site-footer'),
        viewport: { width: innerWidth, height: innerHeight },
      };
    });
    const details = label + ': ' + JSON.stringify(geometry);
    const { dock, reader, workbook, footer, viewport } = geometry;
    const overlaps = (a, b) => Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 1 &&
      Math.min(a.right, b.right) - Math.max(a.left, b.left) > 1;

    assert.ok(dock.height >= 44, 'The reading controls must retain their touch targets: ' + details);
    assert.ok(dock.top >= reader.top - 1 && dock.bottom <= reader.bottom + 1,
      'The dock must stay inside its lesson, including when that lesson scrolls away: ' + details);
    assert.ok(dock.left >= -1 && dock.right <= viewport.width + 1,
      'The dock must stay within the viewport horizontally: ' + details);
    assert.equal(overlaps(dock, workbook), false, 'The dock must never cover the workbook: ' + details);
    assert.equal(overlaps(dock, footer), false, 'The dock must never cover the footer: ' + details);
    if (reading) {
      assert.ok(dock.top >= 0 && dock.bottom <= viewport.height + 1,
        'The dock must stay visible while reading: ' + details);
      // Short units must let the dock stop at the lesson boundary above the viewport bottom.
      if (reader.bottom >= viewport.height) assert.ok(Math.abs(dock.bottom - viewport.height) <= 1,
        'The dock must pin to the viewport bottom while lesson content continues below it: ' + details);
    }
    return geometry;
  }

  async function assertReachable(selector, label) {
    const control = target.locator(selector);
    await control.evaluate(element => element.scrollIntoView({ block: 'center', behavior: 'instant' }));
    await settleLayout();
    assert.ok(await control.evaluate(element => {
      const box = element.getBoundingClientRect();
      const x = box.left + box.width / 2, y = box.top + box.height / 2;
      const hit = document.elementFromPoint(x, y);
      return x >= 0 && x <= innerWidth && y >= 0 && y <= innerHeight &&
        (hit === element || element.contains(hit));
    }), label + ' must be in view and receive pointer input');
    await assertBoundary(label);
    return control;
  }

  try {
    for (const viewport of [{ width: 1280, height: 900 }, { width: 390, height: 844 }]) {
      await target.setViewportSize(viewport);
      for (const mode of ['section', 'whole']) {
        const label = `${viewport.width}px ${mode}`;
        const query = mode === 'whole' ? '?view=all' : '';
        await target.goto(`${origin}/course/chapter-02${query}#ch02-s10`);
        await target.locator('.chapter-reader[data-reading-ready="true"]').waitFor();
        await target.waitForFunction(showAll => {
          const units = [...document.querySelectorAll('.reader-article [data-reading-unit]')];
          return units.length > 1 && (showAll ? units.every(unit => !unit.hidden) : units.filter(unit => !unit.hidden).length === 1);
        }, mode === 'whole');
        await settleLayout();
        await target.locator('#ch02-s10').evaluate(element => element.scrollIntoView({ block: 'start', behavior: 'instant' }));
        const reading = await assertBoundary(label + ' reading', true);
        if (mode === 'whole') assert.ok(reading.reader.height > viewport.height * 3,
          'Whole-chapter coverage needs a lesson much taller than the viewport');

        // A visible dock must also accept the ordinary reading action, not merely occupy the right rectangle.
        const previousHash = new URL(target.url()).hash;
        const next = target.locator('.reader-dock').getByRole('button', { name: 'بخش بعدی', exact: true });
        assert.ok(await next.isVisible() && await next.isEnabled(), label + ' needs usable next-section navigation');
        await next.click();
        await target.waitForURL(url => url.hash !== previousHash);
        assert.equal(new URL(target.url()).searchParams.get('view') === 'all', mode === 'whole',
          'Dock navigation must retain the selected reading mode');

        if (mode === 'whole') {
          await target.evaluate(() => {
            const reader = document.querySelector('.chapter-reader').getBoundingClientRect();
            window.scrollTo({ top: scrollY + reader.top + reader.height / 2, behavior: 'instant' });
          });
          const middle = await assertBoundary(label + ' middle of long chapter', true);
          assert.ok(middle.reader.bottom > viewport.height,
            'The long-chapter midpoint must exercise a pinned dock with content below the viewport');
        }

        // Exercise the transition when the workbook first enters the viewport.
        await target.evaluate(() => {
          const workbook = document.querySelector('#chapter-worksheets').getBoundingClientRect();
          window.scrollTo({ top: scrollY + workbook.top - innerHeight + 48, behavior: 'instant' });
        });
        await assertBoundary(label + ' workbook entering viewport');

        for (const id of ['chapter-worksheets', 'chapter-sources']) {
          const summary = await assertReachable(`#${id} > summary`, label + ' ' + id);
          await summary.click();
          assert.equal(await target.locator('#' + id).evaluate(element => element.open), true,
            label + ' ' + id + ' must open through its visible control');
          await assertBoundary(label + ' expanded ' + id);
          await summary.click();
        }

        await target.evaluate(() => window.scrollTo({ top: document.documentElement.scrollHeight, behavior: 'instant' }));
        await assertBoundary(label + ' page bottom');
        const footerAbout = await assertReachable('.site-footer a[href="/about"]', label + ' footer link');
        await footerAbout.click();
        await target.waitForURL(url => url.pathname === '/about');
        assert.ok(await target.getByRole('heading', { name: 'درباره‌ی دوره', exact: true }).isVisible(),
          label + ' footer navigation must reach About');
      }
    }
    assert.deepEqual(errors, [], 'Reader boundary checks must not cause browser runtime errors');
    console.log('PASS reader dock stays usable within the lesson and leaves workbook/footer clear at 1280/390px in both reading modes');
  } finally {
    await context.close();
  }
}

module.exports = { testReaderDockBoundary };
