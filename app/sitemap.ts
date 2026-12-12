import type { MetadataRoute } from 'next';
import { getAllChapterMetas, getAllWorksheetMetas } from '@/lib/content';
import { getSiteOrigin, isPublicSearchSite } from '@/lib/site-origin';

// Dates record meaningful changes to page content or a shared content template.
// Update the relevant date when publishing a change, including per-page overrides
// when a single lesson or exercise is revised.
const modified = {
  home: '2026-12-11',
  chapters: '2026-12-11',
  workbook: '2026-12-10',
  worksheets: '2026-11-30',
  library: '2026-12-12',
  hamrah: '2026-12-12',
  about: '2026-12-11',
  contact: '2026-12-11',
  terms: '2026-12-11',
  memorial: '2026-11-30',
};

export default function sitemap(): MetadataRoute.Sitemap {
  const siteUrl = getSiteOrigin();
  if (!isPublicSearchSite(siteUrl)) return [];

  const entry = (path: string, lastModified: string, priority: number) => ({
    url: siteUrl + path,
    lastModified,
    changeFrequency: 'monthly' as const,
    priority,
  });

  return [
    entry('/', modified.home, 1),
    ...getAllChapterMetas().map(chapter => entry('/course/' + chapter.slug, modified.chapters, 0.8)),
    entry('/workbook', modified.workbook, 0.8),
    ...getAllWorksheetMetas().map(worksheet => entry('/workbook/' + worksheet.id, modified.worksheets, 0.6)),
    entry('/library', modified.library, 0.7),
    entry('/hamrah', modified.hamrah, 0.6),
    entry('/about', modified.about, 0.5),
    entry('/contact', modified.contact, 0.5),
    entry('/terms', modified.terms, 0.5),
    entry('/memorial', modified.memorial, 0.5),
  ];
}
