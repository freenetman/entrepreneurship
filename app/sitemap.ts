import type { MetadataRoute } from 'next';
import { getAllChapterMetas, getAllWorksheetMetas } from '@/lib/content';
import { getSiteOrigin, isPublicSearchSite } from '@/lib/site-origin';

export default function sitemap(): MetadataRoute.Sitemap {
  const siteUrl = getSiteOrigin();
  if (!isPublicSearchSite(siteUrl)) return [];
  const chapters = getAllChapterMetas();
  const worksheets = getAllWorksheetMetas();

  return [
    { url: `${siteUrl}/`, changeFrequency: 'monthly', priority: 1 },
    { url: `${siteUrl}/course`, changeFrequency: 'monthly', priority: 0.9 },
    ...chapters.map((ch) => ({
      url: `${siteUrl}/course/${ch.slug}`,
      changeFrequency: 'monthly' as const,
      priority: 0.8,
    })),
    { url: `${siteUrl}/workbook`, changeFrequency: 'monthly', priority: 0.8 },
    ...worksheets.map((ws) => ({
      url: `${siteUrl}/workbook/${ws.id}`,
      changeFrequency: 'monthly' as const,
      priority: 0.6,
    })),
    { url: `${siteUrl}/library`, changeFrequency: 'monthly', priority: 0.7 },
    { url: `${siteUrl}/about`, changeFrequency: 'monthly', priority: 0.5 },
    { url: `${siteUrl}/memorial`, changeFrequency: 'monthly', priority: 0.5 },
  ];
}
