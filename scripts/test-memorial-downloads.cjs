const assert = require('node:assert/strict');
const fs = require('node:fs');
const { createHash } = require('node:crypto');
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
    await page.getByRole('tab', { name: 'دانلود', exact: true }).click();
    assert.equal(await page.locator('a[href$=".docx"], a[href*="/source-materials/"], a[href*="KOSGEB"]').count(), 0);
    assert.equal(await page.locator('#downloads a[download]').count(), 3);
    assert.equal(await page.locator('#downloads a[href="/hamrah#advanced-request"]').count(), 1);
    assert.equal(await page.locator('#downloads a[href="/downloads/hamrah-advanced.zip"]').count(), 0);
    for (const [name, size, hash] of [
      ['book.pdf', 5611063, '73bf759c8f6be4ef79e054b771bda6916955a2aaaea1f8b75e8b728f9a0c2e7b'],
      ['workbook.pdf', 5074282, '9040fac33a165c101c3a61a54f813080d886e47f3a781512aa65b5a5c8c05a9c'],
    ]) {
      const href = '/downloads/' + name;
      const response = await context.request.get(base + href);
      assert.equal(response.status(), 200);
      assert.match(response.headers()['content-type'], /^application\/pdf\b/i);
      const bytes = await response.body();
      assert.equal(bytes.length, size);
      assert.equal(createHash('sha256').update(bytes).digest('hex'), hash);
      const link = page.locator(`#downloads a[download][href="${href}"]`);
      await link.waitFor();
      const pending = page.waitForEvent('download');
      await link.click();
      const download = await pending;
      assert.equal(download.suggestedFilename(), name);
      assert.equal(createHash('sha256').update(fs.readFileSync(await download.path())).digest('hex'), hash);
    }
    for (const name of ['hamrah-personal.zip','hamrah-advanced.zip']) {
      const href = '/downloads/'+name;
      const response = await context.request.get(base + href);
      assert.equal(response.status(), 200);
      const bytes = await response.body();
      assert.equal(bytes.readUInt32LE(0), 0x04034b50);
      if (name === 'hamrah-advanced.zip') continue; // Still public by direct URL; normal site flow requests by email.
      const link = page.locator('#downloads a[href="'+href+'"][download]');
      assert.equal(await link.count(), 1);
      const pending = page.waitForEvent('download');
      await link.click();
      const download = await pending;
      assert.equal(download.suggestedFilename(), name);
      assert.equal(createHash('sha256').update(fs.readFileSync(await download.path())).digest('hex'), createHash('sha256').update(bytes).digest('hex'));
    }
    const requestFromLibrary = page.locator('#downloads a[href="/hamrah#advanced-request"]');
    await requestFromLibrary.click();
    await page.waitForURL(url => url.pathname === '/hamrah' && url.hash === '#advanced-request');
    await page.locator('#advanced-request a[data-hamrah-request="advanced"]').waitFor({state:'visible'});
    await page.goBack();
    await page.waitForURL(url => url.pathname === '/library' && url.hash === '#downloads');
    await requestFromLibrary.waitFor({state:'visible'});
    console.log('PASS exact PDF downloads, public archives and library Advanced request navigation');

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
    for (const name of ['book.pdf', 'workbook.pdf', 'hamrah-personal.zip', 'hamrah-advanced.zip', 'hamrah-resources/advanced/index.md', 'hamrah-resources/advanced/templates/financial-model.xlsx']) {
      assert.equal(await page.evaluate(async name => (await fetch('/downloads/' + name)).status, name), 503);
    }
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
        paragraphs: Array.from(document.querySelectorAll('main article p')).filter(p => p.textContent.length > 140).map(p => ({ align: getComputedStyle(p).textAlign, last: getComputedStyle(p).textAlignLast, reflection: Boolean(p.closest('.memorial-page-reflection')) })),
        reflection: (() => { const style = getComputedStyle(document.querySelector('.memorial-page-reflection')); return { background: style.backgroundColor, borders: [style.borderTopWidth, style.borderBottomWidth, style.borderLeftWidth, style.borderRightWidth] }; })(),
        flags: Array.from(document.querySelectorAll('main img')).map(img => img.getBoundingClientRect().width),
      }));
      assert.equal(layout.overflow, false, `Memorial overflow at ${width}px`);
      assert.ok(layout.paragraphs.length >= 4);
      assert.ok(layout.paragraphs.every(p => p.align === 'justify' && p.last === 'center'));
      assert.equal(layout.reflection.background, 'rgba(0, 0, 0, 0)', 'The second memorial paragraph should read as plain prose');
      assert.ok(layout.reflection.borders.every(width => width === '0px'), 'The second memorial paragraph should have no decorative frame');
      assert.deepEqual(layout.flags, [width < 640 ? 42 : 49]);
      if (screenshotDir) await page.screenshot({ path: path.join(screenshotDir, `memorial-${width}-${theme}.png`), fullPage: true });
    }
    // Home, navigation and About copy must use the same memorial identity and current wording.
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto(`${base}/`);
    const homeMemorial = page.locator('.memorial-banner');
    assert.equal(await homeMemorial.count(), 1);
    assert.match(await homeMemorial.innerText(), /بذر امید کاشتند/);
    assert.doesNotMatch(await homeMemorial.innerText(), /دانه‌های امید کاشتند/);
    assert.equal(await page.locator('.site-navigation a[href="/about"]').count(), 1);
    assert.equal(await page.locator('.site-navigation a[href^="/memorial"]').count(), 0);
    assert.equal(await page.locator('.site-footer a[href^="/memorial"]').count(), 1);
    assert.equal(await page.locator('.site-footer a[href="/library#glossary"]').count(), 0);
    assert.equal(await homeMemorial.locator('a[href^="/memorial"]').count(), 1);

    await page.goto(`${base}/memorial/`);
    const memorialText = await page.locator('main').innerText();
    assert.match(memorialText, /بذر امید کاشتند/);
    assert.doesNotMatch(memorialText, /دانه‌های امید کاشتند/);
    assert.equal(await page.locator('.memorial-page-card').count(), 1);
    assert.equal(await page.locator('.memorial-page-reflection').count(), 1);

    await page.goto(`${base}/about`);
    const aboutText = await page.locator('main').innerText();
    for (const heading of ['درباره‌ی دوره', 'برای چه کسانی؟', 'چرا الان؟', 'چطور از دوره استفاده کنیم؟', 'ابزارهای همراه', 'سخنی دارید؟']) {
      assert.ok(aboutText.includes(heading), `Missing About section: ${heading}`);
    }
    assert.ok(aboutText.includes('نصب و استفاده‌ی آفلاین'));
    assert.ok(aboutText.includes('چهار ایستگاه و شانزده فصل'));
    assert.ok(aboutText.includes('یاد بگیرند تا بسازند'));
    assert.ok(!aboutText.includes('حرفی داری؟'));
    assert.equal(await page.locator('.about-guide-link[href="/hamrah"]').count(), 1);
    await page.goto(base + '/hamrah');
    assert.equal(await page.locator('#pwa-card-title').count(), 1);
    assert.equal(await page.locator('#data-management-title').count(), 1);
    assert.equal(await page.locator('a[href="/downloads/hamrah-personal.zip"]').count(), 1);
    assert.equal(await page.locator('a[href="/downloads/hamrah-advanced.zip"]').count(), 0);
    assert.equal(await page.locator('a[href*="/hamrah-resources/advanced/"]').count(), 0);
    const request = page.locator('#advanced-request a[data-hamrah-request="advanced"]');
    assert.equal(await request.count(), 1);
    const mail = new URL(await request.getAttribute('href'));
    const offer = JSON.parse(fs.readFileSync(path.join(process.cwd(),'companion/advanced/offer.json'),'utf8'));
    assert.equal(mail.protocol, 'mailto:');
    assert.equal(mail.pathname, 'salam@iran-karafarin.com');
    assert.equal(mail.searchParams.get('subject'), offer.subject);
    const emailBody = mail.searchParams.get('body');
    assert.ok(emailBody.includes(offer.title) && emailBody.includes(offer.introductionHint));
    assert.match(emailBody, /آخرین نسخه را برایم بفرستید/);
    assert.doesNotMatch(emailBody, /[۰-۹0-9]|امکانات:|\.zip|\.xlsx/);
    assert.ok((await request.getAttribute('href')).length < 2000, 'Keep the encoded email draft compact');
    assert.match(emailBody, /اختیاری/);
    const advancedCard = page.locator('#advanced-request');
    assert.equal(await advancedCard.locator('details[open]').count(), 0);
    assert.equal(await advancedCard.locator('form, input').count(), 0);
    await advancedCard.locator('details').first().locator('summary').click();
    assert.ok((await advancedCard.locator('details').first().innerText()).includes('۲۴ ماهه'));
    assert.equal(await advancedCard.locator('.hamrah-feature-list li').count(), offer.features.length);
    await advancedCard.locator('details').first().locator('summary').click();
    await advancedCard.locator('details').last().locator('summary').click();
    await context.grantPermissions(['clipboard-read','clipboard-write'], { origin: new URL(base).origin });
    await advancedCard.getByRole('button',{name:'کپی موضوع و متن ایمیل',exact:true}).click();
    await advancedCard.getByText('نشانی، موضوع و متن ایمیل کپی شد.',{exact:true}).waitFor();
    const copiedEmail = await page.evaluate(() => navigator.clipboard.readText());
    assert.ok(copiedEmail.includes(offer.subject) && copiedEmail.includes(offer.introductionHint));
    assert.ok(copiedEmail.replace(/\r\n/g, '\n').includes(emailBody.replace(/\r\n/g, '\n')));
    await advancedCard.locator('details').last().locator('summary').click();
    assert.equal(await page.locator('.hamrah-choice').count(), 3);
    assert.deepEqual(await page.locator('.hamrah-choice .hamrah-kicker').allTextContents(), ['همراه خودآموز', 'همراه شخصی', 'همراه پیشرفته']);
    assert.equal(await page.locator('.hamrah-choice .hamrah-kicker[dir="ltr"]').count(), 0);
    assert.equal(await page.locator('#hamrah-advanced-title').innerText(), offer.headline);
    assert.doesNotMatch(await page.locator('#personal').innerText(), /واقعاً خیلی خفنید/);
    assert.equal(await page.locator('.hamrah-choice').first().locator('a[href^="/library"]').count(), 0);
    assert.equal(await page.locator('#hamrah-setup-help a[href="/library#downloads"]').count(), 1);
    assert.equal(await page.locator('.hamrah-choice .hamrah-path-icon svg').count(), 3);
    const generalCard = page.locator('.hamrah-choice-self');
    assert.equal(await generalCard.getByRole('link',{name:'شروع یادگیری',exact:true}).getAttribute('href'), '/#learning-path');
    assert.equal(await generalCard.locator('.hamrah-download').getAttribute('href'), '/#learning-path');
    assert.deepEqual(await advancedCard.locator('.hamrah-feature-preview li').allTextContents(), offer.features.slice(0,3).map(feature => feature.title));
    assert.equal(await request.locator('svg').count(), 1);
    assert.equal(await page.getByRole('heading',{name:'ابزارهای کاربردی سایت',exact:true}).count(), 1);
    assert.equal(await page.locator('.hamrah-utilities #offline').count(), 1);
    assert.equal(await page.locator('.hamrah-utilities #data-management').count(), 1);
    const personalCard = page.locator('.hamrah-choice-personal');
    assert.equal(await personalCard.locator('h3').innerText(), 'اگر فکر می‌کنید خفنید!');
    assert.match(await personalCard.locator('p').first().innerText(), /اگر از هوش مصنوعی استفاده می‌کنید/);
    const prompts = page.locator('#prompts');
    assert.equal(await prompts.evaluate(element => element.open), false);
    assert.equal(await personalCard.locator('#prompts').count(), 1);
    assert.equal(await page.locator('#prompts').count(), 1);
    assert.match(await prompts.locator(':scope > summary').innerText(), /شروع بدون نصب/);
    const promptPageUrl = page.url();
    await prompts.locator(':scope > summary').click();
    assert.equal(page.url(), promptPageUrl, 'Opening the inline prompt must not navigate');
    await prompts.locator('.hamrah-prompt-toolbar').waitFor({ state: 'visible' });
    const promptText = prompts.locator('textarea');
    const preview = prompts.locator('.hamrah-prompt-preview');
    assert.equal(await preview.evaluate(el => el.open), false);
    assert.equal(await promptText.isVisible(), false);
    assert.match(await promptText.inputValue(), /hamrah-resources\/personal\/SKILL\.md/);
    assert.equal(await prompts.locator('a[href="/hamrah#advanced-request"]').count(), 0);
    assert.equal(await prompts.getByRole('link',{name:'دریافت دستورالعمل همراه',exact:true}).count(), 0);
    assert.equal(await prompts.getByRole('link',{name:'فهرست فایل‌های عمومی (آنلاین)',exact:true}).count(), 0);
    assert.equal(await prompts.locator('a[href$="/SKILL.md"], a[href$="/index.md"]').count(), 0);
    const chatgpt = prompts.getByRole('button', {name:'ChatGPT',exact:true});
    const claude = prompts.getByRole('button', {name:'Claude',exact:true});
    assert.equal(await chatgpt.getAttribute('aria-pressed'), 'true');
    await claude.click();
    assert.equal(await claude.getAttribute('aria-pressed'), 'true');
    assert.equal(await chatgpt.getAttribute('aria-pressed'), 'false');
    assert.match(await promptText.inputValue(), /hamrah-resources\/personal\/SKILL\.md/);
    assert.doesNotMatch(await promptText.inputValue(), /hamrah-resources\/advanced|github\.com/);
    assert.match(await promptText.inputValue(), /در Claude/);
    const launch = prompts.getByRole('link',{name:'باز کردن Claude',exact:true});
    assert.equal(await launch.getAttribute('href'), 'https://claude.ai/new');
    assert.equal(await launch.locator('svg').count(), 1);
    await context.grantPermissions(['clipboard-read','clipboard-write'], { origin: new URL(base).origin });
    const copy = prompts.getByRole('button',{name:'کپی',exact:true});
    assert.equal(await copy.locator('svg').count(), 1);
    await copy.click();
    await prompts.getByText('متن کپی شد.',{exact:true}).waitFor();
    assert.equal(await page.evaluate(() => navigator.clipboard.readText()), await promptText.inputValue());
    assert.equal(await preview.evaluate(el => el.open), false, 'Copy must not open the preview');
    await preview.locator('summary').click();
    await promptText.waitFor({state:'visible'});
    await preview.locator('summary').click();
    await page.evaluate(() => Object.defineProperty(navigator.clipboard, 'writeText', {
      configurable: true, value: async () => { throw new Error('Simulated clipboard denial'); }
    }));
    try {
      await copy.click();
      await promptText.waitFor({state:'visible'});
      assert.equal(await promptText.evaluate(el => el.selectionStart === 0 && el.selectionEnd === el.value.length), true);
    } finally {
      await page.evaluate(() => { delete navigator.clipboard.writeText; });
    }
    await preview.locator('summary').click();
    await chatgpt.click();
    assert.match(await promptText.inputValue(), /در ChatGPT/);
    assert.equal(await prompts.getByRole('link',{name:'باز کردن ChatGPT',exact:true}).getAttribute('href'), 'https://chatgpt.com/');
    for (const width of [320, 390, 850, 1024, 1440]) {
      await page.setViewportSize({width,height:900});
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), 'Expanded prompt panel overflows at ' + width + 'px');
      assert.equal(await preview.evaluate(el => el.open), false);
    }
    for (const mode of ['personal','advanced']) {
      const root = base + '/downloads/hamrah-resources/' + mode + '/';
      const index = await page.request.get(root + 'index.md');
      assert.equal(index.status(),200);
      assert.match(await index.text(), /references\/catalog\.md/);
      const skill = await page.request.get(root + 'SKILL.md');
      assert.equal(skill.status(),200);
      assert.match(await skill.text(), /name: hamrah-karafarini/);
    }
    const model = await page.request.get(base + '/downloads/hamrah-resources/advanced/templates/financial-model.xlsx');
    assert.equal(model.status(),200);
    assert.equal((await model.body()).subarray(0,2).toString(),'PK');
    await prompts.locator(':scope > summary').click();
    const faq = page.locator('.hamrah-faq-list');
    assert.equal(await faq.locator('details').count(), 3);
    assert.equal(await faq.locator('details[open]').count(), 0);
    const subscription = faq.locator('#hamrah-subscription-help');
    const subscriptionHelp = subscription.locator('.hamrah-faq-answer');
    assert.equal(await subscriptionHelp.isVisible(), false);
    await subscription.locator('summary').click();
    await subscriptionHelp.waitFor({state:'visible'});
    assert.equal(await faq.locator('details[open]').count(), 1);
    assert.match(await subscriptionHelp.innerText(), /اشتراک پولی شرط استفاده از آن‌ها نیست/);
    assert.match(await subscriptionHelp.innerText(), /تفاوت در ابزارهاست، نه توانمندی شما/);
    assert.match(await subscriptionHelp.innerText(), /همراه پیشرفته با حساب رایگان هم قابل استفاده است/);
    assert.doesNotMatch(await subscriptionHelp.innerText(), /\bAdvanced\b/);
    await subscription.locator('summary').click();
    assert.equal(await page.locator('.hamrah-disclosure[open]').count(), 0);
    const advancedDetails = page.locator('.hamrah-choice-advanced details').first();
    await advancedDetails.locator('summary').focus();
    await page.keyboard.press('Enter');
    assert.equal(await advancedDetails.evaluate(el=>el.open), true);
    await page.keyboard.press('Enter');
    assert.equal(await advancedDetails.evaluate(el=>el.open), false);
    assert.equal(await page.locator('#online, .hamrah-online-card, .hamrah-soon').count(), 0);
    assert.equal(await page.locator('.hamrah-index a[href="#online"]').count(), 0);
    assert.equal(await page.getByRole('heading', { name: 'همراه آنلاین', exact: true }).count(), 0);
    assert.deepEqual(await page.locator('.hamrah-index a').evaluateAll(links => links.map(link => link.getAttribute('href'))), ['#personal', '#offline', '#data-management']);
    for (const { width, theme } of [{width:320,theme:'light'},{width:320,theme:'dark'},{width:390,theme:'dark'},{width:768,theme:'light'},{width:1440,theme:'light'},{width:1440,theme:'dark'}]) {
      await page.setViewportSize({width,height:900});
      await page.evaluate(async theme=>{document.documentElement.setAttribute('data-theme',theme);await document.fonts.ready;},theme);
      assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1), 'Hamrah overflow at '+width+'px');
      assert.equal(await page.locator('.hamrah-disclosure[open]').count(),0);
      assert.equal(await page.locator('.hamrah-utility-grid').evaluate(el => getComputedStyle(el).gridTemplateColumns.split(' ').length), width >= 960 ? 2 : 1);
      assert.ok(await page.locator('#data-management').getByRole('button', {name:'دریافت نسخه‌ی پشتیبان', exact:true}).isVisible());
      assert.ok(await page.locator('#offline .pwa-card-actions button').first().isVisible());
      if (screenshotDir) await page.screenshot({path:path.join(screenshotDir,'hamrah-'+width+'-'+theme+'.png'),fullPage:true});
    }
    await page.setViewportSize({width:390,height:900});
    const generalAction = page.locator('.hamrah-choice').first().getByRole('link', {name:'نصب و استفاده‌ی آفلاین', exact:true});
    assert.equal(await generalAction.getAttribute('href'), '#offline');
    await generalAction.click();
    await page.waitForURL(url => url.pathname.replace(/\/$/, '') === '/hamrah' && url.hash === '#offline');
    const offlineDetails = page.locator('#offline details.pwa-offline-details');
    await offlineDetails.waitFor({state:'visible'});
    assert.equal(await offlineDetails.evaluate(el => el.open), false);
    assert.equal(await offlineDetails.locator('.pwa-offline-scope').isVisible(), false);
    await offlineDetails.locator('summary').focus();
    await page.keyboard.press('Enter');
    assert.equal(await offlineDetails.evaluate(el => el.open), true);
    await offlineDetails.locator('.pwa-offline-scope').waitFor({state:'visible'});
    await page.setViewportSize({width:320,height:900});
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1), 'Expanded offline details overflow at 320px');
    await offlineDetails.locator('summary').click();
    assert.equal(await offlineDetails.evaluate(el => el.open), false);
    await page.setViewportSize({width:390,height:900});
    const startLearning = page.locator('#offline').getByRole('link', {name:'شروع یادگیری (با یا بدون نصب)', exact:true});
    await startLearning.waitFor({state:'visible'});
    assert.equal(await startLearning.getAttribute('href'), '/#learning-path');
    await startLearning.click();
    await page.waitForURL(url => url.pathname === '/' && url.hash === '#learning-path');
    await page.locator('#learning-path').waitFor({state:'visible'});
    await page.goto(base + '/hamrah');
    await page.locator('.hamrah-choice-self').getByRole('link',{name:'شروع یادگیری',exact:true}).click();
    await page.waitForURL(url => url.pathname === '/' && url.hash === '#learning-path');
    await page.locator('#learning-path').waitFor({state:'visible'});
    console.log('PASS mobile self-study provides direct learning and optional offline setup');
    await page.goto(base + '/about');

    // Review the real About layout alongside the existing memorial screenshots.
    for (const { width, theme } of [
      { width: 1440, theme: 'light' }, { width: 768, theme: 'light' },
      { width: 390, theme: 'light' }, { width: 320, theme: 'light' },
      { width: 390, theme: 'dark' }, { width: 1440, theme: 'dark' },
    ]) {
      await page.setViewportSize({ width, height: 900 });
      await page.evaluate(async theme => {
        document.documentElement.setAttribute('data-theme', theme);
        await document.fonts.ready;
      }, theme);
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), true, `About overflow at ${width}px`);
      if (screenshotDir) await page.screenshot({ path: path.join(screenshotDir, `about-${width}-${theme}.png`), fullPage: true });
    }

    await page.setViewportSize({ width: 390, height: 900 });
    await page.goto(`${base}/`);
    await page.getByRole('button', { name: 'باز کردن منوی اصلی' }).click();
    const mobileAboutLink = page.locator('a.site-navigation-link[href="/about"]');
    await mobileAboutLink.waitFor({ state: 'visible' });
    for (const width of [390, 320]) {
      await page.setViewportSize({ width, height: 900 });
      const mobileStyles = await page.locator('.site-navigation').evaluate(nav => {
        const measure = link => {
          const style = getComputedStyle(link);
          const title = link.querySelector('span').getBoundingClientRect();
          const description = link.querySelector('small').getBoundingClientRect();
          return {
            background: style.backgroundColor,
            border: style.borderInlineStartWidth,
            color: style.color,
            titleRight: title.right,
            descriptionLeft: description.left,
            separator: getComputedStyle(link, '::before').insetInlineStart,
          };
        };
        return {
          about: measure(nav.querySelector('a.site-navigation-link[href="/about"]')),
          myPath: measure(nav.querySelector('a[href="/my-learning"]')),
        };
      });
      assert.equal(mobileStyles.about.background, 'rgba(0, 0, 0, 0)', 'Inactive mobile About row must not have a filled card');
      assert.equal(mobileStyles.about.border, mobileStyles.myPath.border);
      assert.equal(mobileStyles.about.color, mobileStyles.myPath.color);
      assert.ok(Math.abs(mobileStyles.about.titleRight - mobileStyles.myPath.titleRight) <= 1, 'Mobile About title must align with other rows');
      assert.ok(Math.abs(mobileStyles.about.descriptionLeft - mobileStyles.myPath.descriptionLeft) <= 1, 'Mobile About description must align with other rows');
      assert.equal(mobileStyles.about.separator, mobileStyles.myPath.separator);
    }
    await mobileAboutLink.click();
    await page.waitForURL(url => url.pathname === '/about');
    await page.getByRole('button', { name: 'باز کردن منوی اصلی' }).click();
    await mobileAboutLink.waitFor({ state: 'visible' });
    assert.equal(await mobileAboutLink.getAttribute('aria-current'), 'page');
    assert.notEqual(await mobileAboutLink.evaluate(element => getComputedStyle(element).backgroundColor), 'rgba(0, 0, 0, 0)', 'Active About destination must remain highlighted');
    assert.deepEqual(errors, []);
    console.log('PASS memorial visual consistency, About copy and preserved offline/data sections');
    console.log('PASS memorial flags, centered justification and responsive layout');
  } finally {
    await context.close();
  }
}

module.exports = { testMemorialAndDownloads };
