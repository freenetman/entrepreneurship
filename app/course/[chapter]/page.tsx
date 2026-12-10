import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { getAllChapterMetas, getChapter, getReferences } from '@/lib/content';
import { ChapterReader } from '@/components/course/chapter-reader';
import { ChapterNav } from '@/components/course/chapter-nav';
import { SourcesList } from '@/components/course/reference-text';
import { extractSourceIds } from '@/lib/content-presentation';
import { buildReadingUnits, chapterOutcome, readableTitle, sectionWordCount, toPersianNumber } from '@/lib/reading-units';
import { worksheetLabel } from '@/lib/workbook-presentation';
import { absoluteUrl, breadcrumbData, pageMetadata } from '@/lib/seo';
import { getChapterSeo } from '@/lib/seo-copy';
import { StructuredData } from '@/components/structured-data';
import { getLearningStation } from '@/lib/learning-route';

interface Props { params: Promise<{ chapter: string }>; }

export async function generateStaticParams() {
  return getAllChapterMetas().map(chapter => ({ chapter: chapter.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { chapter: slug } = await params;
  const chapter = getChapter(slug);
  if (!chapter) return { title: 'فصل یافت نشد' };
  const seo = getChapterSeo(chapter);
  return pageMetadata({ path: '/course/' + chapter.slug, title: seo.title, description: seo.description });
}

export default async function ChapterPage({ params }: Props) {
  const { chapter: slug } = await params;
  const chapter = getChapter(slug);
  if (!chapter) notFound();
  const metas = getAllChapterMetas();
  const station = getLearningStation(chapter.id);
  const stationChapters = metas.filter(item => item.id >= station.first && item.id <= station.last);
  const references = getReferences();
  const sourceIds = new Set(extractSourceIds(JSON.stringify(chapter.sections)));
  const sources = references.filter(reference => sourceIds.has(reference.id));
  const units = buildReadingUnits(chapter.sections);
  const seo = getChapterSeo(chapter);
  const outcome = chapterOutcome(chapter.sections);
  // The manifest and chapter carry the same full-text estimate. Summing rounded
  // unit estimates inflated the hero and made it disagree with the course index.
  const readMinutes = chapter.estimatedReadMinutes ?? Math.max(1, Math.ceil(chapter.sections.reduce((sum, section) => sum + sectionWordCount(section), 0) / 200));

  return <div className="chapter-page">
    <StructuredData data={breadcrumbData([
      { name: 'خانه', path: '/' },
      { name: 'مسیر یادگیری', path: '/#learning-path' },
      { name: seo.title, path: '/course/' + chapter.slug },
    ])} />
    <StructuredData data={{
      '@context': 'https://schema.org',
      '@type': ['Article', 'LearningResource'],
      '@id': absoluteUrl('/course/' + chapter.slug + '#lesson'),
      mainEntityOfPage: absoluteUrl('/course/' + chapter.slug),
      headline: seo.title,
      name: seo.title,
      description: seo.description,
      abstract: seo.summary,
      inLanguage: 'fa',
      isAccessibleForFree: true,
      learningResourceType: 'درس',
      isPartOf: { '@id': absoluteUrl('/#course') },
      citation: sources.map(source => ({ '@type': 'CreativeWork', name: source.title, ...(source.url ? { url: source.url } : {}) })),
    }} />
    <nav aria-label="مسیر" className="chapter-breadcrumb"><Link href="/">خانه</Link><span aria-hidden="true">/</span><Link href="/#learning-path">مسیر یادگیری</Link><span aria-hidden="true">/</span><span aria-current="page">فصل {toPersianNumber(chapter.id)}</span></nav>
    <nav className="chapter-route" data-learning-stage={station.id} aria-label="جای این فصل در مسیر یادگیری">
      <div className="chapter-route-context">
        <span>فصل {toPersianNumber(chapter.id)} از {toPersianNumber(metas.length)}</span>
        <Link href={`/#${station.id}`} prefetch={false}>{station.title}</Link>
      </div>
      <ol className="chapter-route-list">
        {stationChapters.map(item => <li key={item.id}>
          <Link className="chapter-route-link" href={`/course/${item.slug}`} prefetch={false} aria-current={item.id === chapter.id ? 'page' : undefined} aria-label={`فصل ${toPersianNumber(item.id)}: ${readableTitle(item.title)}`} title={readableTitle(item.title)}>
            <span className="chapter-route-number" aria-hidden="true">{toPersianNumber(item.id)}</span>
            <span className="chapter-route-title" aria-hidden="true">{readableTitle(item.title)}</span>
          </Link>
        </li>)}
      </ol>
    </nav>
    <header className="chapter-hero">
      <div>
        <div className="chapter-eyebrow"><span>فصل {toPersianNumber(chapter.id)}</span><span>{toPersianNumber(units.length)} بخش کوتاه</span><span>حدود {toPersianNumber(readMinutes)} دقیقه مطالعه</span></div>
        <h1>{seo.title}</h1>
        <p className="chapter-hero-description">{readableTitle(chapter.title)}</p>
      </div>
      <div className="chapter-outcome"><span className="chapter-outcome-label">چیزی که می‌سازید</span><p>{outcome}</p><Link href={`/workbook?chapter=${chapter.id}`}>{toPersianNumber(chapter.worksheets.length)} تمرین همراه فصل</Link></div>
    </header>

    <section className="chapter-summary" aria-labelledby="chapter-summary-title">
      <h2 id="chapter-summary-title">در یک نگاه</h2>
      <p>{seo.summary}</p>
      <Link href="/about#about-editorial-title">روش تدوین و منابع دوره</Link>
    </section>

    <ChapterReader key={chapter.id} chapterId={chapter.id} sections={chapter.sections} readMinutes={readMinutes} references={references} nextChapterSlug={chapter.nextChapterSlug} />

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
