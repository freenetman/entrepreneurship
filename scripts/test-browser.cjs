const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const { parse } = require('node-html-parser');
const { testReadingExperience } = require('./test-reading-experience.cjs');
const { testWorkbookExperience } = require('./test-workbook-experience.cjs');
const { testPwaInstall } = require('./test-pwa-install.cjs');
const { testMemorialAndDownloads } = require('./test-memorial-downloads.cjs');
const { prepareOfflinePackageContext, testOfflinePackage } = require('./test-offline-package.cjs');
(async () => {
 const browser=await chromium.launch({headless:true,...(process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH ? { executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH } : {}),args:['--no-sandbox']});
 const context=await browser.newContext();
 // The one-time suggestion has its own fresh-context tests below.
 await context.addInitScript(() => localStorage.setItem('entrepreneurship:install-prompt-seen:v1', '1'));
 const page=await context.newPage();const errors=[];page.on('pageerror',e=>errors.push(e.message));
 const base=process.env.TEST_BASE_URL || 'http://localhost:3102';
 const siteOrigin = new URL(process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000').origin;
 for (let attempt = 0; ; attempt++) {
   try { const response = await fetch(base, { redirect: 'manual' }); if (!response.ok) throw new Error('Site not ready'); break; }
   catch (error) { if (attempt >= 30) throw error; await new Promise(resolve => setTimeout(resolve, 1000)); }
 }
 if (siteOrigin.startsWith('https://')) {
   const route = '/course/chapter-01?source=redirect-check';
   const redirect = await fetch(base + route, {
     redirect: 'manual', headers: { 'X-Forwarded-Proto': 'http', 'X-Forwarded-Host': 'unexpected.example' },
   });
   assert.equal(redirect.status, 308);
   assert.equal(redirect.headers.get('location'), siteOrigin + route);
 }
 const secureHome = await fetch(base, { redirect: 'manual', headers: { 'X-Forwarded-Proto': 'https' } });
 assert.equal(secureHome.status, 200);
 const home = parse(await secureHome.text());
 const canonical = home.querySelector('link[rel="canonical"]')?.getAttribute('href');
 assert.ok(canonical, 'The homepage must declare a canonical URL');
 assert.equal(new URL(canonical).href, siteOrigin + '/');
 const robots = await fetch(`${base}/robots.txt`);
 assert.equal(robots.status, 200);
 assert.ok((await robots.text()).includes(`Sitemap: ${siteOrigin}/sitemap.xml`));
 const sitemap = await fetch(`${base}/sitemap.xml`);
 assert.equal(sitemap.status, 200);
 const entries = Array.from((await sitemap.text()).matchAll(/<loc>(.*?)<\/loc>/g), match => new URL(match[1]));
 assert.ok(entries.some(url => url.pathname === '/course/chapter-01'));
 assert.ok(entries.some(url => url.pathname === '/about'));
 assert.ok(entries.every(url => url.origin === siteOrigin));
 console.log('PASS deployment origin in canonical URLs and sitemap, and HTTPS handling');
 const worker = await fetch(`${base}/sw.js`, { redirect: 'manual' });
 assert.equal(worker.status, 200, 'The deployment must serve the service worker at /sw.js');
 assert.match(worker.headers.get('content-type') || '', /\bjavascript\b/);
 assert.match(worker.headers.get('cache-control') || '', /\bno-cache\b/);
 assert.equal(worker.headers.get('service-worker-allowed'), '/');
 const fallback = await fetch(`${base}/offline`, { redirect: 'manual' });
 assert.equal(fallback.status, 200, 'The precached fallback must be directly reachable on the hosting origin');
 assert.match(await fallback.text(), /بدون اتصال اینترنت/);
 await page.goto(base+'/my-learning#app-and-data');
 await page.getByRole('heading',{name:'پیشرفت من',exact:true}).waitFor();
 assert.equal(await page.getByRole('heading',{name:'مدیریت داده‌ها',exact:true}).count(),0);
 assert.equal(await page.getByRole('heading',{name:'نصب و استفاده‌ی آفلاین',exact:true}).count(),0);
 await page.getByRole('link',{name:'نصب و مدیریت داده‌ها',exact:true}).click();
 await page.waitForURL(url=>url.pathname==='/about'&&url.hash==='#app-and-data');
 await page.getByRole('heading',{name:'درباره‌ی دوره',exact:true}).waitFor();
 await page.getByRole('heading',{name:'نصب و استفاده‌ی آفلاین',exact:true}).waitFor();
 await page.getByRole('heading',{name:'مدیریت داده‌ها',exact:true}).waitFor();
 assert.equal(await page.getByRole('link',{name:'salam@iran-karafarin.com',exact:true}).getAttribute('href'),'mailto:salam@iran-karafarin.com');
 await page.getByRole('button',{name:'وارد کردن داده',exact:true}).waitFor();
 console.log('PASS progress links to About with install, data controls and contact email');
 await page.goto(base+'/workbook/W-03-10');
 await page.locator('table :is(input, textarea)').first().waitFor();
 const tables=page.locator('table');
 // Edit separate fields rapidly: previously the shared timer dropped the first.
 await tables.nth(0).locator(':is(input, textarea)').nth(1).fill('first-table-persisted');
 await tables.nth(1).locator(':is(input, textarea)').nth(1).fill('second-table-persisted');
 await page.getByText('ذخیره شد ✓',{exact:true}).waitFor();
 await page.reload();await page.locator('table :is(input, textarea)').first().waitFor();
 assert.equal(await page.locator('table').nth(0).locator(':is(input, textarea)').nth(1).inputValue(),'first-table-persisted');
 assert.equal(await page.locator('table').nth(1).locator(':is(input, textarea)').nth(1).inputValue(),'second-table-persisted');
 console.log('PASS rapid edits to multiple fields survive reload');
 await page.locator('table').nth(0).locator(':is(input, textarea)').nth(1).fill('must-be-cleared');
 page.once('dialog',d=>d.accept());await page.getByRole('button',{name:'پاک کردن پاسخ‌ها',exact:true}).click();
 // A click dispatches the async action; wait for the committed clear before reloading.
 await page.waitForFunction(() => document.querySelectorAll('table')[0].querySelectorAll('input, textarea')[1].value !== 'must-be-cleared');
 await page.reload();await page.locator('table :is(input, textarea)').first().waitFor();
 assert.notEqual(await page.locator('table').nth(0).locator(':is(input, textarea)').nth(1).inputValue(),'must-be-cleared');
 console.log('PASS clear does not resurrect queued answers');
 await page.goto(base+'/workbook/W-01-01');await page.locator('table :is(input, textarea)').first().waitFor();
 await page.locator('table :is(input, textarea)').nth(1).fill('backup-answer');await page.getByText('ذخیره شد ✓',{exact:true}).waitFor();
 await page.getByRole('button',{name:'علامت‌گذاری به عنوان تکمیل‌شده',exact:true}).click();
 await page.getByRole('status').filter({hasText:'این تمرین را تکمیل‌شده علامت زده‌اید'}).waitFor();
 await page.goto(base+'/about#data-management');const downloadEvent=page.waitForEvent('download');await page.getByRole('button',{name:'خروجی JSON',exact:true}).click();
 const dl=await downloadEvent;const json=fs.readFileSync(await dl.path(),'utf8');assert.ok(json.includes('backup-answer'));
 page.once('dialog',d=>d.accept());await Promise.all([page.waitForEvent('load'),page.getByRole('button',{name:'پاک کردن همه‌ی داده‌ها',exact:true}).click()]);
 await page.getByRole('button',{name:'وارد کردن داده',exact:true}).waitFor();
 await Promise.all([page.waitForEvent('load'), page.locator('input[type=file]').setInputFiles({name:'backup.json',mimeType:'application/json',buffer:Buffer.from(json)})]);
 await page.goto(base+'/workbook/W-01-01');await page.locator('table :is(input, textarea)').first().waitFor();
 assert.equal(await page.locator('table :is(input, textarea)').nth(1).inputValue(),'backup-answer');console.log('PASS export/clear/import round trip');
 await page.goto(base+'/search?q='+encodeURIComponent('خلق ارزش'));await page.locator('a[href^="/library?term="]').first().waitFor();
 await page.getByRole('button',{name:'واژه‌نامه',exact:true}).click();await page.locator('a[href^="/library?term="]').first().waitFor();console.log('PASS glossary search and type filter');
 await testReadingExperience(page, base, path.join(process.cwd(), 'test-results/reading-experience'));
 // A late glossary entry must be reachable even though the library initially shows twelve terms.
 const lateTerm = require('../content/glossary.json').at(-1).term;
 await page.goto(base+'/search?q='+encodeURIComponent(lateTerm));
 await page.locator('a[href^="/library?term="]').first().waitFor();
 await page.locator('a[href^="/library?term="]').filter({hasText:lateTerm}).first().click();
 await page.getByRole('searchbox',{name:'جستجو در واژه‌نامه',exact:true}).waitFor();
 assert.equal(await page.getByRole('searchbox',{name:'جستجو در واژه‌نامه',exact:true}).inputValue(),lateTerm);
 await page.locator('#glossary p').filter({hasText:lateTerm}).first().waitFor();
 await page.goto(base+'/workbook');
 await page.locator('a[href^="/workbook/W-"]').first().waitFor();
 assert.equal(await page.locator('a[href^="/workbook/W-"]').count(),12);
 await page.getByRole('button',{name:'صفحه بعدی',exact:true}).click();
 await page.waitForURL(url=>url.searchParams.get('page')==='2');
 await page.getByRole('combobox',{name:'فیلتر فصل',exact:true}).selectOption('1');
 await page.waitForURL(url=>url.searchParams.get('chapter')==='1'&&!url.searchParams.has('page'));
 await page.waitForFunction(()=>document.querySelectorAll('a[href^="/workbook/W-"]').length===9);
 console.log('PASS paginated exercises and exact glossary search destinations');
 await testWorkbookExperience(page, base, path.join(process.cwd(), 'test-results/reading-experience'));
 // A restored backup supersedes a newer browser-only reading location.
 await page.goto(base+'/about#data-management');
 const readingDownloadEvent=page.waitForEvent('download');
 await page.getByRole('button',{name:'خروجی JSON',exact:true}).click();
 const readingDownload=await readingDownloadEvent;
 const readingBackup=fs.readFileSync(await readingDownload.path(),'utf8');
 const importedProgress=JSON.parse(readingBackup).progress.find(item=>item.chapterId===1);
 assert.ok(importedProgress);
 await page.evaluate(()=>localStorage.setItem('learning-location:1','ch01-s23'));
 await Promise.all([page.waitForEvent('load'),page.locator('input[type=file]').setInputFiles({name:'reading-backup.json',mimeType:'application/json',buffer:Buffer.from(readingBackup)})]);
 assert.equal(await page.evaluate(()=>localStorage.getItem('learning-location:1')),importedProgress.lastSectionId);
 page.once('dialog',d=>d.accept());
 await Promise.all([page.waitForEvent('load'),page.getByRole('button',{name:'پاک کردن همه‌ی داده‌ها',exact:true}).click()]);
 assert.equal(await page.evaluate(()=>localStorage.getItem('learning-location:1')),null);
 await page.getByRole('button',{name:'وارد کردن داده',exact:true}).waitFor();
 await Promise.all([page.waitForEvent('load'),page.locator('input[type=file]').setInputFiles({name:'reading-backup.json',mimeType:'application/json',buffer:Buffer.from(readingBackup)})]);
 console.log('PASS reading-location reset and backup reconciliation');
 await testPwaInstall(browser, base);
 await testMemorialAndDownloads(browser, base, path.join(process.cwd(), 'test-results/reading-experience'));
 const offlinePackage = await prepareOfflinePackageContext(browser, base, path.join(process.cwd(), 'test-results/reading-experience'));
 await page.goto(base+'/course/chapter-01');assert.equal(await page.locator('link[rel=canonical]').getAttribute('href'),siteOrigin+'/course/chapter-01');
 const registration = await page.evaluate(async () => {
   const ready = await navigator.serviceWorker.ready;
   return { scope: ready.scope, scriptURL: ready.active?.scriptURL };
 });
 assert.equal(registration.scope, new URL('/', base).href);
 assert.equal(registration.scriptURL, new URL('/sw.js', base).href);
 await page.reload();
 await page.waitForFunction(()=>navigator.serviceWorker.controller?.state === 'activated');
 // Wait for the controlled page to settle and the offline fallback to be cached.
 await page.waitForLoadState('networkidle');
 await page.waitForFunction(async () => Boolean(await caches.match('/offline', { ignoreSearch: true })));
 // CI supplies the PID of its own isolated server process group. Stopping it
 // makes the origin unavailable even if browser offline emulation misses a worker.
 if (process.env.TEST_SERVER_PID) {
   const serverPid = Number(process.env.TEST_SERVER_PID);
   assert.ok(Number.isInteger(serverPid) && serverPid > 1, 'Invalid test server PID');
   process.kill(-serverPid, 'SIGTERM');
   let originStopped = false;
   for (let attempt = 0; attempt < 50; attempt++) {
     try { await fetch(base, { signal: AbortSignal.timeout(1000) }); }
     catch { originStopped = true; break; }
     await new Promise(resolve => setTimeout(resolve, 100));
   }
   assert.ok(originStopped, 'The test origin must be stopped before offline navigation');
 }
 await context.setOffline(true);
 const offlinePage = await context.newPage();
 offlinePage.on('pageerror', error => errors.push(error.message));
 const cachedChapter = await offlinePage.goto(base+'/course/chapter-01');
 assert.equal(cachedChapter?.status(), 200);
 assert.equal(cachedChapter?.fromServiceWorker(), true, 'An opened chapter must be served by the worker with the origin stopped');
 await offlinePage.locator('.chapter-reader[data-reading-ready="true"]').waitFor();
 console.log('PASS previously opened chapter remains usable without the origin');
 const offlineResponse = await offlinePage.goto(base+'/unvisited-offline-test');
 assert.ok(offlineResponse, 'Offline navigation must produce a document response');
 assert.equal(offlineResponse.status(), 200);
 assert.equal(offlineResponse.fromServiceWorker(), true, 'An unvisited route must be served by the offline fallback');
 console.log('Offline navigation diagnostics', JSON.stringify({
   url: offlinePage.url(), status: offlineResponse?.status(),
   responseIsFallback: offlineResponse ? (await offlineResponse.text()).includes('بدون اتصال اینترنت') : null,
   headings: await offlinePage.locator('h1').allTextContents(),
 }));
 try { await offlinePage.getByRole('heading',{name:/بدون اتصال اینترنت/}).waitFor(); }
 catch (error) {
   console.error('Offline document state', JSON.stringify({url:offlinePage.url(),title:await offlinePage.title(),body:(await offlinePage.locator('body').innerText()).slice(0,500),errors}));
   throw error;
 }
 console.log('PASS installed service worker and offline fallback');
 await testOfflinePackage(offlinePackage, base, path.join(process.cwd(), 'test-results/reading-experience'));
 assert.deepEqual(errors,[]);console.log('PASS no browser runtime errors');
 await browser.close();
})().catch(e=>{console.error(e);process.exit(1)});
