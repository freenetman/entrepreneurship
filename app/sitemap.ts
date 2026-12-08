import type { MetadataRoute } from 'next';
import { getAllChapterMetas, getAllWorksheetMetas } from '@/lib/content';
import { getSiteOrigin } from '@/lib/site-origin';

export default function sitemap(): MetadataRoute.Sitemap {
  const siteUrl = getSiteOrigin();
  const chapters = getAllChapterMetas();
  const worksheets = getAllWorksheetMetas();

  return [
    { url: `${siteUrl}/`, lastModified: new Date(), changeFrequency: 'monthly', priority: 1 },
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
    { url: `${siteUrl}/my-learning`, changeFrequency: 'monthly', priority: 0.5 },
    { url: `${siteUrl}/about`, changeFrequency: 'monthly', priority: 0.5 },
    { url: `${siteUrl}/search`, changeFrequency: 'monthly', priority: 0.5 },
  ];
}
