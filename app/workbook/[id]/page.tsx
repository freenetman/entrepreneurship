import { absoluteUrl, breadcrumbData, pageMetadata, worksheetDescription } from '@/lib/seo';
import { StructuredData } from '@/components/structured-data';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { getAllChapterMetas, getAllWorksheetMetas, getWorksheet } from '@/lib/content';
import { ContentRenderer } from '@/components/course/content-renderer';
import { plainText } from '@/lib/content-presentation';
import { readableTitle, toPersianNumber } from '@/lib/reading-units';
import { worksheetCategoryLabels, worksheetLabel } from '@/lib/workbook-presentation';
import { WorksheetPageClient } from './page-client';
import { getLearningStation } from '@/lib/learning-route';
import { DiscoveryIcon } from '@/components/site';

interface Props { params: Promise<{ id: string }> }

export async function generateStaticParams() {
  return getAllWorksheetMetas().map(worksheet => ({ id: worksheet.id }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const worksheet = getWorksheet(id);
  if (!worksheet) return { title: 'تمرین یافت نشد' };
  return pageMetadata({
    path: '/workbook/' + worksheet.id,
    title: worksheet.title + '؛ ' + worksheetLabel(worksheet.id) + ' فصل ' + toPersianNumber(worksheet.chapterId),
    description: worksheetDescription(worksheet),
  });
}

export default async function WorksheetPage({ params }: Props) {
  const { id } = await params;
  const worksheet = getWorksheet(id);
  if (!worksheet) notFound();
  const sameChapter = getAllWorksheetMetas().filter(item => item.chapterId === worksheet.chapterId);
  const currentIndex = sameChapter.findIndex(item => item.id === worksheet.id);
  const previous = sameChapter[currentIndex - 1];
  const next = sameChapter[currentIndex + 1];
  const chapter = getAllChapterMetas().find(item => item.id === worksheet.chapterId)!;
  const label = worksheetLabel(worksheet.id);
  const station = getLearningStation(worksheet.chapterId);
  const stageLabel = ['گام اول', 'گام دوم', 'گام سوم', 'گام چهارم'][Math.floor((worksheet.chapterId - 1) / 4)];

  return <article className="worksheet-page" data-learning-stage={station.id}>
    <StructuredData data={breadcrumbData([
      { name: 'خانه', path: '/' },
      { name: 'دفتر تمرین کارآفرینی', path: '/workbook' },
      { name: worksheet.title, path: '/workbook/' + worksheet.id },
    ])} />
    <StructuredData data={{
      '@context': 'https://schema.org',
      '@type': ['CreativeWork', 'LearningResource'],
      '@id': absoluteUrl('/workbook/' + worksheet.id + '#exercise'),
      url: absoluteUrl('/workbook/' + worksheet.id),
      name: worksheet.title,
      description: worksheetDescription(worksheet),
      inLanguage: 'fa',
      isAccessibleForFree: true,
      learningResourceType: 'تمرین',
      isPartOf: { '@id': absoluteUrl('/course/' + chapter.slug + '#lesson') },
    }} />
    <nav aria-label="مسیر" className="worksheet-breadcrumb">
      <Link href="/workbook">دفتر تمرین</Link><span aria-hidden="true">/</span>
      <Link href={'/workbook?chapter=' + worksheet.chapterId}>فصل {toPersianNumber(worksheet.chapterId)}</Link><span aria-hidden="true">/</span>
      <span aria-current="page">{label}</span>
    </nav>
    <header className="worksheet-header">
      <Link href={'/workbook?stage=' + station.id} className="worksheet-stage-link"><DiscoveryIcon name={station.id} /><span>{stageLabel} | {station.title}</span></Link>
      <div className="worksheet-heading-meta">
        <span className="worksheet-number">{label}</span>
        <span className="worksheet-category" data-category={worksheet.category}>{worksheetCategoryLabels[worksheet.category]}</span>
        <span>{toPersianNumber(currentIndex + 1)} از {toPersianNumber(sameChapter.length)} تمرین این فصل</span>
        {worksheet.estimatedMinutes && <span>حدود {toPersianNumber(worksheet.estimatedMinutes)} دقیقه</span>}
      </div>
      <h1>{worksheet.title}</h1>
      <p className="worksheet-chapter-context">فصل {toPersianNumber(chapter.id)} | {readableTitle(chapter.title)}</p>
      {worksheet.description && <p className="worksheet-description">{plainText(worksheet.description)}</p>}
      {worksheet.objective && <p className="worksheet-objective"><strong>هدف تمرین: </strong>{plainText(worksheet.objective)}</p>}
      <div className="worksheet-header-actions"><a href="#worksheet-responses">رفتن به پاسخ‌ها</a><Link href={'/course/' + chapter.slug}>مطالعه فصل</Link><Link href={'/workbook?chapter=' + chapter.id}>تمرین‌های این فصل</Link></div>
    </header>
    {!!worksheet.instructions?.length && <details className="worksheet-instructions" open>
      <summary>راهنمای انجام تمرین</summary>
      {worksheet.instructions.map(section => <div key={section.id}>
        <ContentRenderer blocks={section.content} chapterId={worksheet.chapterId} />
        {section.subsections.map(subsection => <section key={subsection.id}><h2>{plainText(subsection.title)}</h2><ContentRenderer blocks={subsection.content} chapterId={worksheet.chapterId} /></section>)}
      </div>)}
    </details>}
    <section id="worksheet-responses" className="worksheet-responses" aria-labelledby="worksheet-responses-title">
      <h2 id="worksheet-responses-title">پاسخ‌های شما</h2>
      <WorksheetPageClient worksheet={worksheet} />
    </section>
    <nav className="worksheet-navigation" aria-label="جابه‌جایی بین تمرین‌ها">
      {previous ? <Link href={'/workbook/' + previous.id} rel="prev"><span>تمرین قبلی | {worksheetLabel(previous.id)}</span><strong>{previous.title}</strong></Link> : <Link href={'/course/' + chapter.slug}><span>پیش از شروع تمرین‌ها</span><strong>مطالعه فصل {toPersianNumber(chapter.id)}</strong></Link>}
      {next ? <Link href={'/workbook/' + next.id} rel="next"><span>تمرین بعدی | {worksheetLabel(next.id)}</span><strong>{next.title}</strong></Link> : <Link href={'/workbook?chapter=' + chapter.id}><span>به پایان تمرین‌های این فصل رسیدید</span><strong>مرور تمرین‌های فصل {toPersianNumber(chapter.id)}</strong></Link>}
    </nav>
    <Link href={'/workbook?chapter=' + chapter.id} className="worksheet-back-link">بازگشت به تمرین‌های فصل {toPersianNumber(chapter.id)}</Link>
  </article>;
}
