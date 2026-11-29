import type { MetadataRoute } from 'next';
import { getAllChapterMetas, getAllWorksheetMetas } from '@/lib/content';

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? 'http://localhost:3000';

export default function sitemap(): MetadataRoute.Sitemap {
  const chapters = getAllChapterMetas();
  const worksheets = getAllWorksheetMetas();

  return [
    { url: siteUrl, lastModified: new Date(), changeFrequency: 'monthly', priority: 1 },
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
    { url: `${siteUrl}/search`, changeFrequency: 'monthly', priority: 0.5 },
  ];
}
