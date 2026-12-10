import { pageMetadata } from '@/lib/seo';
import type { Metadata } from 'next';
import { getAllChapterMetas, getChapter } from '@/lib/content';
import { buildReadingUnits } from '@/lib/reading-units';
import { getChapterSeo } from '@/lib/seo-copy';
import { plainText } from '@/lib/content-presentation';
import type { LearningChapterMeta } from '@/lib/learning-summary';
import { MyLearningPageClient } from './page-client';
import '@/components/my-learning/learning-dashboard.css';

export const metadata: Metadata = pageMetadata({
  path: "/my-learning",
  title: "پیشرفت من",
  description: "مشاهده‌ی جداگانه‌ی پیشرفت مطالعه و تمرین، بخش‌های باقی‌مانده و ادامه‌ی یادگیری از جای قبلی.",
  index: false,
});

export default function MyLearningPage() {
  const chapters: LearningChapterMeta[] = getAllChapterMetas().map(meta => {
    const chapter = getChapter(meta.slug);
    if (!chapter) throw new Error(`Missing chapter: ${meta.slug}`);
    return {
      ...meta,
      title: getChapterSeo(meta).title,
      readingUnits: buildReadingUnits(chapter.sections).map(unit => ({
        id: unit.id,
        title: plainText(unit.title),
        sectionIds: unit.sections.map(section => section.id),
        anchorIds: unit.sections.flatMap(section => [section.id, ...section.subsections.map(subsection => subsection.id)]),
      })),
      worksheetIds: chapter.worksheets.map(worksheet => worksheet.id),
    };
  });

  return (
    <div className="learning-progress-page">
      <header className="learning-progress-heading">
        <p className="discovery-eyebrow">هر بار، یک گام جلوتر</p>
        <h1>پیشرفت من</h1>
        <p>چه خوانده‌اید، چه تمرین کرده‌اید و از کجا ادامه بدهید.</p>
      </header>
      <MyLearningPageClient chapters={chapters} />
    </div>
  );
}
