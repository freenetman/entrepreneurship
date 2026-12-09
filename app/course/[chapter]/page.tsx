import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { getAllChapterMetas, getChapter, getReferences } from '@/lib/content';
import { ChapterReader } from '@/components/course/chapter-reader';
import { ChapterNav } from '@/components/course/chapter-nav';
import { SourcesList } from '@/components/course/reference-text';
import { extractSourceIds } from '@/lib/content-presentation';
import { buildReadingUnits, readableTitle, toPersianNumber } from '@/lib/reading-units';
import { worksheetLabel } from '@/lib/workbook-presentation';
import { brandSocialImage } from '@/lib/brand';

interface Props { params: Promise<{ chapter: string }>; }

export async function generateStaticParams() {
  return getAllChapterMetas().map(chapter => ({ chapter: chapter.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { chapter: slug } = await params;
  const chapter = getChapter(slug);
  if (!chapter) return { title: 'فصل یافت نشد' };
  return {
    alternates: { canonical: `/course/${chapter.slug}` },
    title: chapter.title, description: chapter.description,
    openGraph: { title: `${chapter.title} | دانش برای ساختن`, description: chapter.description, images: [brandSocialImage] },
  };
}

export default async function ChapterPage({ params }: Props) {
  const { chapter: slug } = await params;
  const chapter = getChapter(slug);
  if (!chapter) notFound();
  const metas = getAllChapterMetas();
  const references = getReferences();
  const sourceIds = new Set(extractSourceIds(JSON.stringify(chapter.sections)));
  const sources = references.filter(reference => sourceIds.has(reference.id));
  const units = buildReadingUnits(chapter.sections);
  const outcome = chapter.sections[0]?.content.find(block => block.text?.startsWith('خروجی عملی'))?.text?.replace(/^خروجی عملی\s*/, '');

  return <div className="chapter-page">
    <nav aria-label="مسیر" className="chapter-breadcrumb"><Link href="/">خانه</Link><span aria-hidden="true">/</span><Link href="/course">مسیر دوره</Link><span aria-hidden="true">/</span><span aria-current="page">فصل {toPersianNumber(chapter.id)}</span></nav>
    <header className="chapter-hero">
      <div>
        <div className="chapter-eyebrow"><span>فصل {toPersianNumber(chapter.id)}</span><span>{toPersianNumber(units.length)} بخش کوتاه</span><span>حدود {toPersianNumber(units.reduce((sum, unit) => sum + unit.minutes, 0))} دقیقه مطالعه</span></div>
        <h1>{readableTitle(chapter.title)}</h1>
        <p className="chapter-hero-description">{chapter.description}</p>
      </div>
      <div className="chapter-outcome"><span className="chapter-outcome-label">چیزی که می‌سازید</span><p>{outcome || 'یک تصمیم روشن و یک گام عملی برای کسب‌وکار خودتان'}</p><Link href={`/workbook?chapter=${chapter.id}`}>{toPersianNumber(chapter.worksheets.length)} تمرین همراه فصل</Link></div>
    </header>

    <ChapterReader key={chapter.id} chapterId={chapter.id} sections={chapter.sections} references={references} nextChapterSlug={chapter.nextChapterSlug} />

    {chapter.worksheets.length > 0 && <details className="chapter-extras" id="chapter-worksheets">
      <summary>دفتر تمرین این فصل | {toPersianNumber(chapter.worksheets.length)} برگه</summary>
      <div className="chapter-worksheet-links">{chapter.worksheets.map(worksheet => <Link key={worksheet.id} href={`/workbook/${worksheet.id}`}><span>{worksheet.category === 'core' ? 'ضروری' : worksheet.category === 'advanced' ? 'تکمیلی' : 'اختیاری'}</span>{worksheetLabel(worksheet.id)}: {worksheet.title}</Link>)}</div>
    </details>}
    {sources.length > 0 && <details className="chapter-extras" id="chapter-sources">
      <summary>منابع و مطالعه‌ی بیشتر | {toPersianNumber(sources.length)} منبع</summary>
      <SourcesList references={sources} />
    </details>}
    <ChapterNav prevSlug={chapter.prevChapterSlug} nextSlug={chapter.nextChapterSlug} prevTitle={metas.find(item => item.slug === chapter.prevChapterSlug)?.title} nextTitle={metas.find(item => item.slug === chapter.nextChapterSlug)?.title} />
  </div>;
}
