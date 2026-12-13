const { testAgentDiscovery } = require('./test-agent-discovery.cjs');
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const net = require('node:net');
const fs = require('fs');
const path = require('path');
const { parse } = require('node-html-parser');
const { testReadingExperience } = require('./test-reading-experience.cjs');
const { testReaderDockBoundary } = require('./test-reader-dock-boundary.cjs');
const { testWorkbookExperience } = require('./test-workbook-experience.cjs');
const { testPwaInstall } = require('./test-pwa-install.cjs');
const { testMemorialAndDownloads } = require('./test-memorial-downloads.cjs');
const { testMyLearningExperience } = require('./test-my-learning-experience.cjs');
const { testWorkbookOverview } = require('./test-workbook-overview.cjs');
const { testLibraryNavigation } = require('./test-library-navigation.cjs');
const { testNavigationHistory } = require('./test-navigation-history.cjs');
const { prepareOfflinePackageContext, testOfflinePackage } = require('./test-offline-package.cjs');
async function stopTestOrigin(base, serverPid) {
  assert.ok(Number.isInteger(serverPid) && serverPid > 1, 'Invalid test server PID');
  const origin = new URL(base);
  const host = origin.hostname.replace(/^\[|\]$/g, '');
  assert.ok(['localhost', '127.0.0.1', '::1'].includes(host), 'Only an isolated loopback test origin may be stopped');
  const port = Number(origin.port || (origin.protocol === 'https:' ? 443 : 80));
  const signalGroup = signal => {
    try { process.kill(-serverPid, signal); }
    catch (error) { if (error.code !== 'ESRCH') throw error; }
  };
  const connectionRefused = () => new Promise(resolve => {
    // Use a new TCP connection, never a pooled HTTP connection. A timeout is not proof of shutdown.
    const socket = net.createConnection({ host, port, autoSelectFamily: true });
    const finish = refused => { socket.destroy(); resolve(refused); };
    socket.setTimeout(1000, () => finish(false));
    socket.once('connect', () => finish(false));
    socket.once('error', error => finish(error.code === 'ECONNREFUSED' &&
      (!error.errors || error.errors.every(item => item.code === 'ECONNREFUSED'))));
  });
  const waitForRefusal = async () => {
    const deadline = Date.now() + 5000;
    do {
      if (await connectionRefused()) return true;
      await new Promise(resolve => setTimeout(resolve, 100));
    } while (Date.now() < deadline);
    return false;
  };
  signalGroup('SIGTERM');
  if (await waitForRefusal()) return;
  console.log('Test origin still listening after SIGTERM; stopping its isolated process group with SIGKILL');
  signalGroup('SIGKILL');
  assert.ok(await waitForRefusal(), 'The test origin must be stopped before offline navigation');
}

(async () => {
 const browser=await chromium.launch({headless:true,...(process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH ? { executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH } : {}),args:['--no-sandbox']});
 const context=await browser.newContext();
 // The one-time suggestion has its own fresh-context tests below.
 await context.addInitScript(() => localStorage.setItem('entrepreneurship:install-prompt-seen:v1', '1'));
 const page=await context.newPage();const errors=[];page.on('pageerror',e=>errors.push(e.message));
 const base=process.env.TEST_BASE_URL || 'http://localhost:3102';
 const siteOrigin = new URL(process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000').origin;
 const publicSearchSite = siteOrigin === 'https://iran-karafarin.com';
 const contentManifest = require('../content/manifest.json');
 const publicPaths = [
   '/', '/workbook', '/library', '/about', '/hamrah', '/contact', '/terms', '/memorial',
   ...contentManifest.chapters.map(chapter => '/course/' + chapter.slug),
   ...contentManifest.worksheets.map(worksheet => '/workbook/' + worksheet.id),
 ];
 function assertRedirectLocation(response, route) {
   assert.equal(response.status, 308);
   const destination = new URL(response.headers.get('location'));
   const requested = new URL(route, siteOrigin);
   assert.equal(destination.origin, siteOrigin, 'Redirects must retain the build origin, including DEV');
   assert.equal(destination.pathname, requested.pathname);
   assert.deepEqual([...destination.searchParams], [...requested.searchParams], 'Redirects must retain the complete query');
 }
 function assertSearchMetadata(response, html, pathname, indexable) {
   assert.equal(response.status, 200);
   const canonical = html.querySelector('link[rel="canonical"]')?.getAttribute('href');
   assert.ok(canonical, `${pathname} must declare a canonical URL`);
   assert.equal(new URL(canonical).href, new URL(pathname, siteOrigin).href, `${pathname} must use its build origin and canonical path`);
   const directives = (html.querySelector('meta[name="robots"]')?.getAttribute('content') || '').toLowerCase().split(/[,\s]+/);
   assert.ok(directives.includes(indexable ? 'index' : 'noindex'), `${pathname} must declare the intended index policy`);
   assert.equal(directives.includes('noindex'), !indexable, `${pathname} must not inherit the opposite index policy`);
   assert.ok(directives.includes('follow'), `${pathname} must retain link discovery`);
   if (!publicSearchSite) assert.match(response.headers.get('x-robots-tag') || '', /\bnoindex\b/, 'Preview responses need noindex headers as well as HTML metadata');
   if (indexable) assert.doesNotMatch(response.headers.get('x-robots-tag') || '', /\bnoindex\b/, 'Public content must not carry a preview noindex header');
 }
 for (let attempt = 0; ; attempt++) {
   try { const response = await fetch(base, { redirect: 'manual' }); if (!response.ok) throw new Error('Site not ready'); break; }
   catch (error) { if (attempt >= 30) throw error; await new Promise(resolve => setTimeout(resolve, 1000)); }
 }
 if (siteOrigin.startsWith('https://')) {
   const route = '/course/chapter-01?source=redirect-check&term=flow%20%26%20value';
   const redirect = await fetch(base + route, {
     redirect: 'manual', headers: { 'X-Forwarded-Proto': 'http', 'X-Forwarded-Host': 'unexpected.example' },
   });
   assertRedirectLocation(redirect, route);
 }
 if (publicSearchSite) {
   const route = '/workbook/W-03-10?source=www-check&term=flow%20%26%20value';
   // Node fetch may discard a Host override; send the actual host header over HTTP.
   const transport = require(new URL(base).protocol === 'https:' ? 'node:https' : 'node:http');
   const redirect = await new Promise((resolve, reject) => {
     const request = transport.get(base + route, {
       headers: { Host: 'www.iran-karafarin.com', 'X-Forwarded-Proto': 'https' },
     }, response => {
       response.resume();
       resolve({ status: response.statusCode, headers: { get: name => response.headers[name.toLowerCase()] ?? null } });
     });
     request.on('error', reject);
     request.setTimeout(10000, () => request.destroy(new Error('Hostname redirect check timed out')));
   });
   assertRedirectLocation(redirect, route);
 }
 const secureHome = await fetch(base, { redirect: 'manual', headers: { 'X-Forwarded-Proto': 'https' } });
 const home = parse(await secureHome.text());
 assertSearchMetadata(secureHome, home, '/', publicSearchSite);
 await testAgentDiscovery({ base, siteOrigin, home, secureHome, browser });
 const legacyQuery = '?source=legacy-course&term=flow%20%26%20value&tag=a&tag=b';
 for (const method of ['GET', 'HEAD']) {
   for (const query of ['', legacyQuery]) {
     const response = await fetch(base + '/course' + query, {
       method, redirect: 'manual', headers: { 'X-Forwarded-Proto': 'https' },
     });
     assert.equal(response.status, 308, 'The old course landing must permanently redirect');
     const destination = new URL(response.headers.get('location'), base);
     assert.equal(destination.origin, new URL(base).origin);
     assert.equal(destination.pathname, '/');
     assert.deepEqual([...destination.searchParams], [...new URL(base + '/course' + query).searchParams]);
   }
 }
 const slashResponse = await fetch(base + '/course/' + legacyQuery, {
   redirect: 'manual', headers: { 'X-Forwarded-Proto': 'https' },
 });
 assert.equal(slashResponse.status, 308);
 const slashDestination = new URL(slashResponse.headers.get('location'), base);
 assert.equal(slashDestination.origin, new URL(base).origin);
 assert.ok(['/', '/course'].includes(slashDestination.pathname));
 assert.deepEqual([...slashDestination.searchParams], [...new URL(base + '/course/' + legacyQuery).searchParams]);
 const robots = await fetch(`${base}/robots.txt`);
 assert.equal(robots.status, 200);
 const robotRules = await robots.text();
 if (publicSearchSite) assert.ok(robotRules.includes(`Sitemap: ${siteOrigin}/sitemap.xml`));
 else assert.doesNotMatch(robotRules, /^Sitemap:/mi, 'Preview robots must not advertise a sitemap');
 assert.doesNotMatch(robotRules, /^Disallow:\s*\/$/mi, 'Crawlers must be able to read page-level noindex directives');
 const sitemap = await fetch(`${base}/sitemap.xml`);
 assert.equal(sitemap.status, 200);
 const sitemapXml = await sitemap.text();
 const entries = Array.from(sitemapXml.matchAll(/<loc>(.*?)<\/loc>/g), match => new URL(match[1]));
 if (publicSearchSite) {
   assert.deepEqual(entries.map(url => url.pathname).sort(), [...publicPaths].sort(), 'The production sitemap must include each public lesson/exercise once and exclude utilities');
   assert.equal([...sitemapXml.matchAll(/<lastmod>\d{4}-\d{2}-\d{2}<\/lastmod>/g)].length, entries.length);
   assert.ok(entries.every(url => url.origin === siteOrigin && !url.search && !url.hash));
 } else {
   assert.equal(entries.length, 0, 'Preview deployments must publish no indexable sitemap URLs');
 }
 await Promise.all([
   { path: '/course/chapter-01', indexable: publicSearchSite },
   { path: '/workbook/W-03-10', indexable: publicSearchSite },
   { path: '/search', indexable: false },
   { path: '/my-learning', indexable: false },
   { path: '/offline', indexable: false },
 ].map(async ({ path, indexable }) => {
   const response = await fetch(base + path, { redirect: 'manual', headers: { 'X-Forwarded-Proto': 'https' } });
   assertSearchMetadata(response, parse(await response.text()), path, indexable);
 }));
 console.log(`PASS search policy, canonical URLs and redirects (${publicSearchSite ? entries.length + ' public sitemap URLs' : 'preview noindex with an empty sitemap'})`);
 const worker = await fetch(`${base}/sw.js`, { redirect: 'manual' });
 assert.equal(worker.status, 200, 'The deployment must serve the service worker at /sw.js');
 assert.match(worker.headers.get('content-type') || '', /\bjavascript\b/);
 assert.match(worker.headers.get('cache-control') || '', /\bno-cache\b/);
 assert.equal(worker.headers.get('service-worker-allowed'), '/');
 const fallback = await fetch(`${base}/offline`, { redirect: 'manual' });
 assert.equal(fallback.status, 200, 'The precached fallback must be directly reachable on the hosting origin');
 assert.match(await fallback.text(), /بدون اتصال اینترنت/);
 await page.goto(base+'/my-learning#app-and-data');
 await page.getByRole('button',{name:'متوجه شدم',exact:true}).click();
 await page.getByRole('heading',{name:'مسیر من',exact:true}).waitFor();
 assert.equal(await page.getByRole('heading',{name:'مدیریت داده‌ها',exact:true}).count(),0);
 assert.equal(await page.getByRole('heading',{name:'نصب و استفاده‌ی آفلاین',exact:true}).count(),0);
 await page.getByRole('link',{name:'نصب و مدیریت داده‌ها',exact:true}).click();
 await page.waitForURL(url=>url.pathname==='/hamrah'&&url.hash==='#data-management');
 await page.getByRole('heading',{name:'همراه!',exact:true}).waitFor();
 await page.getByRole('heading',{name:'نصب و استفاده‌ی آفلاین',exact:true}).waitFor();
 await page.getByRole('heading',{name:'مدیریت داده‌ها',exact:true}).waitFor();
 await page.goto(base+'/about');
 assert.equal(await page.locator('.about-contact').getByRole('link',{name:'salam@iran-karafarin.com',exact:true}).getAttribute('href'),'mailto:salam@iran-karafarin.com');
 await page.goto(base+'/hamrah#data-management');
 await page.getByRole('button',{name:'بازیابی از فایل پشتیبان',exact:true}).waitFor();
 console.log('PASS progress links to Hamrah with install and data controls; About retains contact email');
 await testNavigationHistory(browser, base);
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
 await page.goto(base+'/hamrah#data-management');const downloadEvent=page.waitForEvent('download');await page.getByRole('button',{name:'دریافت نسخه‌ی پشتیبان',exact:true}).click();
 const dl=await downloadEvent;const json=fs.readFileSync(await dl.path(),'utf8');assert.ok(json.includes('backup-answer'));
 page.once('dialog',d=>d.accept());await Promise.all([page.waitForEvent('load'),page.getByRole('button',{name:'پاک کردن همه‌ی داده‌ها',exact:true}).click()]);
 await page.getByRole('button',{name:'بازیابی از فایل پشتیبان',exact:true}).waitFor();
 await Promise.all([page.waitForEvent('load'), page.locator('input[type=file]').setInputFiles({name:'backup.json',mimeType:'application/json',buffer:Buffer.from(json)})]);
 await page.goto(base+'/workbook/W-01-01');await page.locator('table :is(input, textarea)').first().waitFor();
 assert.equal(await page.locator('table :is(input, textarea)').nth(1).inputValue(),'backup-answer');console.log('PASS export/clear/import round trip');
 await page.goto(base+'/search?q='+encodeURIComponent('خلق ارزش'));await page.locator('a[href^="/library?term="]').first().waitFor();
 await page.getByRole('button',{name:'واژه‌نامه',exact:true}).click();await page.locator('a[href^="/library?term="]').first().waitFor();console.log('PASS glossary search and type filter');
 await testReadingExperience(page, base, path.join(process.cwd(), 'test-results/reading-experience'));
 await testReaderDockBoundary(page, base);
 // Search links focus an exact entry; clearing the filter exposes the complete glossary.
 const glossaryTerms = require('../content/glossary.json');
 const lateTerm = glossaryTerms.at(-1).term;
 await page.goto(base+'/search?q='+encodeURIComponent(lateTerm));
 await page.locator('a[href^="/library?term="]').first().waitFor();
 await page.locator('a[href^="/library?term="]').filter({hasText:lateTerm}).first().click();
 await page.getByRole('searchbox',{name:'جستجو در واژه‌نامه',exact:true}).waitFor();
 await page.waitForFunction(term=>document.querySelector('input[aria-label="جستجو در واژه‌نامه"]')?.value===term,lateTerm);
 assert.equal(await page.getByRole('searchbox',{name:'جستجو در واژه‌نامه',exact:true}).inputValue(),lateTerm);
 await page.locator('#glossary dt').filter({hasText:lateTerm}).first().waitFor();
 await page.getByRole('searchbox',{name:'جستجو در واژه‌نامه',exact:true}).fill('');
 await page.waitForFunction(count=>document.querySelectorAll('#glossary dt').length===count,glossaryTerms.length);
 assert.equal(await page.locator('#glossary dd').count(),glossaryTerms.length);
 assert.equal(await page.getByRole('button',{name:'نمایش واژه‌های بیشتر',exact:true}).count(),0);
 await page.goto(base+'/workbook');
 await page.locator('a[data-workbook-card]').first().waitFor();
 assert.equal(await page.locator('a[data-workbook-card]').count(),12);
 await page.getByRole('button',{name:'صفحه بعدی',exact:true}).click();
 await page.waitForURL(url=>url.searchParams.get('page')==='2');
 await page.locator('.workbook-scope-details > summary').click();
 await page.locator('[data-workbook-chapter="1"]').click();
 await page.waitForURL(url=>url.searchParams.get('chapter')==='1'&&!url.searchParams.has('page'));
 await page.waitForFunction(()=>document.querySelectorAll('a[data-workbook-card]').length===9);
 console.log('PASS paginated exercises and exact glossary search destinations');
 await testWorkbookExperience(page, base, path.join(process.cwd(), 'test-results/reading-experience'));
 // A restored backup supersedes a newer browser-only reading location.
 await page.goto(base+'/hamrah#data-management');
 const readingDownloadEvent=page.waitForEvent('download');
 await page.getByRole('button',{name:'دریافت نسخه‌ی پشتیبان',exact:true}).click();
 const readingDownload=await readingDownloadEvent;
 const readingBackup=fs.readFileSync(await readingDownload.path(),'utf8');
 const importedProgress=JSON.parse(readingBackup).progress.find(item=>item.chapterId===1);
 assert.ok(importedProgress);
 await page.evaluate(()=>{
   localStorage.setItem('learning-location:1','ch01-s23');
   localStorage.setItem('learning-location:recent',JSON.stringify({chapterId:1,anchor:'ch01-s23',updatedAt:Date.now()}));
 });
 await Promise.all([page.waitForEvent('load'),page.locator('input[type=file]').setInputFiles({name:'reading-backup.json',mimeType:'application/json',buffer:Buffer.from(readingBackup)})]);
 assert.equal(await page.evaluate(()=>localStorage.getItem('learning-location:1')),importedProgress.lastSectionId);
 const latestImportedProgress=[...JSON.parse(readingBackup).progress].sort((a,b)=>b.lastVisitedAt-a.lastVisitedAt)[0];
 assert.deepEqual(await page.evaluate(()=>JSON.parse(localStorage.getItem('learning-location:recent'))),{
   chapterId:latestImportedProgress.chapterId,anchor:latestImportedProgress.lastSectionId,updatedAt:latestImportedProgress.lastVisitedAt,
 },'Import must replace the recent-reading cursor with a location from the restored backup');
 page.once('dialog',d=>d.accept());
 await Promise.all([page.waitForEvent('load'),page.getByRole('button',{name:'پاک کردن همه‌ی داده‌ها',exact:true}).click()]);
 assert.equal(await page.evaluate(()=>localStorage.getItem('learning-location:1')),null);
 assert.equal(await page.evaluate(()=>localStorage.getItem('learning-location:recent')),null,'Clear must remove the recent-reading cursor too');
 await page.getByRole('button',{name:'بازیابی از فایل پشتیبان',exact:true}).waitFor();
 await Promise.all([page.waitForEvent('load'),page.locator('input[type=file]').setInputFiles({name:'reading-backup.json',mimeType:'application/json',buffer:Buffer.from(readingBackup)})]);
 console.log('PASS reading-location reset and backup reconciliation');
 await testPwaInstall(browser, base);
 await testMemorialAndDownloads(browser, base, path.join(process.cwd(), 'test-results/reading-experience'));
 await testMyLearningExperience(browser, base, path.join(process.cwd(), 'test-results/reading-experience'));
 await testWorkbookOverview(browser, base, path.join(process.cwd(), 'test-results/reading-experience'));
 await testLibraryNavigation(browser, base, path.join(process.cwd(), 'test-results/reading-experience'));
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
   await stopTestOrigin(base, serverPid);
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
