import assert from 'node:assert/strict';
import { getManifest, getWorksheet } from '../lib/content';
import { absoluteUrl, pageMetadata, searchRobots, worksheetDescription } from '../lib/seo';
import { getSiteOrigin, isPublicSearchSite } from '../lib/site-origin';
import { GET as robots } from '../app/robots.txt/route';
import { prefersMarkdown } from '../lib/markdown-accept';
import sitemap from '../app/sitemap';
import { siteNextConfig } from '../lib/next-site-config';
import { GET as redirectCourse, HEAD as headCourse } from '../app/course/route';

const publicOrigin = 'https://iran-karafarin.com';
const manifest = getManifest();
const publicPaths = [
  '/', '/workbook', '/library', '/about', '/hamrah', '/contact', '/terms', '/memorial',
  ...manifest.chapters.map(chapter => '/course/' + chapter.slug),
  ...manifest.worksheets.map(worksheet => '/workbook/' + worksheet.id),
];
const utilities = ['/search', '/my-learning', '/offline'];

async function main() {
  const previousOrigin = process.env.NEXT_PUBLIC_SITE_URL;
  try {
    for (const origin of [publicOrigin, 'https://ka.artemisclinics.com', 'https://entrepreneurship.example', 'http://localhost:3000']) {
      process.env.NEXT_PUBLIC_SITE_URL = origin;
      const isPublic = origin === publicOrigin;
      assert.equal(getSiteOrigin(), origin);
      assert.equal(isPublicSearchSite(), isPublic);
      assert.deepEqual(searchRobots(), { index: isPublic, follow: true });
      assert.deepEqual(searchRobots(false), { index: false, follow: true });

      const metadata = pageMetadata({ path: '/course/chapter-01', title: 'درس', description: 'توضیح درس' });
      assert.deepEqual(metadata.robots, { index: isPublic, follow: true });
      assert.equal(metadata.alternates?.canonical, '/course/chapter-01');
      assert.equal(absoluteUrl('/course/chapter-01'), origin + '/course/chapter-01');
      for (const path of utilities) {
        assert.deepEqual(pageMetadata({ path, title: 'ابزار', description: 'ابزار دوره', index: false }).robots, { index: false, follow: true });
      }

      const rules = await robots().text();
      assert.match(rules, /^User-agent: \*\nAllow: \/$/m);
      assert.deepEqual(rules.match(/^Disallow: .*$/gm), ['Disallow: /api/']);
      assert.match(rules, /^Content-Signal: search=yes, ai-input=yes, ai-train=no$/m);
      const entries = sitemap();
      if (isPublic) {
        assert.ok(rules.includes('Sitemap: ' + origin + '/sitemap.xml'));
        assert.deepEqual(entries.map(entry => entry.url).sort(), publicPaths.map(path => origin + path).sort());
        assert.ok(entries.every(entry => typeof entry.lastModified === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(entry.lastModified)));
        assert.ok(new Set(entries.map(entry => entry.lastModified)).size > 1, 'Lastmod must reflect meaningful changes by route');
      } else {
        assert.doesNotMatch(rules, /^Sitemap:/m);
        assert.equal(entries.length, 0);
      }

      // Read the same typed policy object used by Next, without depending on
      // the root export being a function (some hosting adapters use objects).
      const settings = siteNextConfig;
      const headers = await settings.headers?.() ?? [];
      const blanketNoindex = headers.some(rule => rule.source === '/:path*' && rule.headers.some(header =>
        header.key.toLowerCase() === 'x-robots-tag' && /\bnoindex\b/i.test(header.value)));
      assert.equal(blanketNoindex, !isPublic, 'Production HTML/assets must not inherit the preview-wide noindex header');
      const redirects = await settings.redirects?.() ?? [];
      assert.ok(redirects.every(rule => new URL(rule.destination, origin).origin === origin), 'No build may redirect visitors to a different environment');
      assert.ok(!redirects.some(rule => rule.source === '/course'), 'The legacy URL must exercise the actual route');
      const query = '?source=legacy-course&term=flow%20%26%20value&tag=a&tag=b&next=https%3A%2F%2Fother.example';
      for (const [method, handler] of [['GET', redirectCourse], ['HEAD', headCourse]] as const) {
        const response = handler(new Request(origin + '/course' + query, {
          method, headers: { 'X-Forwarded-Host': 'unexpected.example' },
        }));
        assert.equal(response.status, 308);
        assert.equal(response.headers.get('location'), '/' + query);
        assert.equal(new URL(response.headers.get('location')!, origin).origin, origin);
        assert.equal(await response.text(), '');
      }
      assert.equal(redirectCourse(new Request(origin + '/course')).headers.get('location'), '/');
      if (origin.startsWith('http:')) {
        assert.deepEqual(redirects, [], 'Local development must not inherit production host or scheme redirects');
      } else {
        assert.ok(redirects.some(rule => rule.permanent && rule.source === '/:path*' && rule.destination === origin + '/:path*'
          && rule.has?.some(condition => condition.type === 'header' && condition.key === 'x-forwarded-proto' && condition.value === 'http')));
      }
      const hostRedirects = redirects.filter(rule => rule.has?.some(condition => condition.type === 'host'));
      assert.equal(hostRedirects.length, isPublic ? 1 : 0, 'Only the public build may normalize the www hostname');
      if (isPublic) {
        assert.ok(hostRedirects[0].has?.some(condition => condition.type === 'host' && condition.value === 'www.iran-karafarin.com'));
        assert.equal(hostRedirects[0].destination, publicOrigin + '/:path*');
      }
    }
    process.env.NEXT_PUBLIC_SITE_URL = publicOrigin + '/';
    assert.ok(isPublicSearchSite(), 'A trailing slash must not accidentally noindex the public build');
  } finally {
    if (previousOrigin === undefined) delete process.env.NEXT_PUBLIC_SITE_URL;
    else process.env.NEXT_PUBLIC_SITE_URL = previousOrigin;
  }

  for (const accept of ['text/markdown', 'text/markdown;q=0.9, text/html;q=0.5', 'text/markdown, */*']) {
    assert.ok(prefersMarkdown(accept), accept);
  }
  for (const accept of [null, '*/*', 'text/*', 'text/markdown;q=0, */*', 'text/html, text/markdown;q=0.5', 'text/markdown;q=oops']) {
    assert.ok(!prefersMarkdown(accept), String(accept));
  }

  const descriptions = manifest.worksheets.map(meta => {
    const worksheet = getWorksheet(meta.id);
    assert.ok(worksheet);
    const description = worksheetDescription(worksheet);
    assert.ok(description.includes(worksheet.title), `${meta.id}: the snippet must identify the actual exercise`);
    assert.ok(description.length > worksheet.title.length && description.length <= 180, `${meta.id}: a useful snippet must remain bounded`);
    assert.doesNotMatch(description, /\[S\d{3}\]|\b[WKPI]-?\d{2}(?:-\d{2})?\b/, `${meta.id}: internal source codes must not leak into snippets`);
    assert.doesNotMatch(description, /جدول\s*[0-9۰-۹٠-٩]+/, `${meta.id}: generic table labels are not exercise descriptions`);
    return description;
  });
  assert.equal(new Set(descriptions).size, descriptions.length, 'Distinct exercises must not collapse to duplicate descriptions');
  console.log(`Search policy passed: ${publicPaths.length} production URLs, isolated DEV/preview/local indexing, safe origin redirects and ${descriptions.length} useful worksheet descriptions.`);
}

main().catch(error => { console.error(error); process.exitCode = 1; });
