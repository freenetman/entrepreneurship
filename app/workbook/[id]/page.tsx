import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { getAllWorksheetMetas, getWorksheet } from '@/lib/content';
import { ContentRenderer } from '@/components/course/content-renderer';
import { WorksheetPageClient } from './page-client';

interface Props {
  params: Promise<{ id: string }>;
}

export async function generateStaticParams() {
  const metas = getAllWorksheetMetas();
  return metas.map((m) => ({ id: m.id }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const ws = getWorksheet(id);
  if (!ws) return { title: 'برگه یافت نشد' };
  return {
    alternates: { canonical: `/workbook/${ws.id}` },
    title: ws.title,
    description: ws.description ?? ws.objective ?? `برگه تمرین ${ws.id} از دوره جامع کارآفرینی`,
  };
}

function categoryLabel(cat: string): string {
  if (cat === 'core') return 'ضروری';
  if (cat === 'advanced') return 'تکمیلی';
  return 'اختیاری';
}

function categoryClass(cat: string): string {
  if (cat === 'core') return 'bg-primary/10 text-primary';
  if (cat === 'advanced') return 'bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300';
  return 'bg-secondary text-muted-foreground';
}

function westernToPersian(num: number): string {
  return String(num).replace(/[0-9]/g, (d) => '۰۱۲۳۴۵۶۷۸۹'[parseInt(d)]);
}

export default async function WorksheetPage({ params }: Props) {
  const { id } = await params;
  const worksheet = getWorksheet(id);
  if (!worksheet) notFound();

  // Find next worksheet in same chapter
  const allMetas = getAllWorksheetMetas();
  const sameChapter = allMetas.filter((m) => m.chapterId === worksheet.chapterId);
  const currentIdx = sameChapter.findIndex((m) => m.id === worksheet.id);
  const nextWs = currentIdx >= 0 && currentIdx < sameChapter.length - 1 ? sameChapter[currentIdx + 1] : null;
  const chapterSlug = `chapter-${String(worksheet.chapterId).padStart(2, '0')}`;

  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
      {/* Breadcrumb */}
      <nav aria-label="مسیر" className="mb-6 flex items-center gap-2 text-sm text-muted-foreground">
        <Link href="/" className="hover:text-foreground">خانه</Link>
        <span aria-hidden>/</span>
        <Link href="/workbook" className="hover:text-foreground">دفتر تمرین</Link>
        <span aria-hidden>/</span>
        <span className="text-foreground">{worksheet.id}</span>
      </nav>

      {/* Header */}
      <div className="mb-8">
        <div className="mb-3 flex flex-wrap items-center gap-2">
          <span className={`rounded-md px-2.5 py-1 text-xs font-bold ${categoryClass(worksheet.category)}`}>
            {worksheet.id}
          </span>
          <span className={`rounded-md px-2 py-0.5 text-xs ${categoryClass(worksheet.category)} opacity-80`}>
            {categoryLabel(worksheet.category)}
          </span>
          <Link
            href={`/course/${chapterSlug}`}
            className="rounded-md border border-border px-2 py-0.5 text-xs text-muted-foreground hover:text-foreground"
          >
            فصل {westernToPersian(worksheet.chapterId)}
          </Link>
          {worksheet.estimatedMinutes && (
            <span className="text-xs text-muted-foreground">
              ~{westernToPersian(worksheet.estimatedMinutes)} دقیقه
            </span>
          )}
        </div>
        <h1 className="mb-2 text-2xl font-bold leading-tight text-foreground sm:text-3xl">
          {worksheet.title}
        </h1>
        {worksheet.description && (
          <p className="mt-2 text-sm leading-7 text-muted-foreground">{worksheet.description}</p>
        )}
        {worksheet.objective && (
          <div className="mt-3 rounded-lg bg-secondary/40 px-4 py-3 text-sm leading-6 text-muted-foreground">
            <span className="font-medium text-foreground">هدف: </span>
            {worksheet.objective}
          </div>
        )}
      </div>

      {worksheet.instructions?.map(section => <section key={section.id} className="mb-6">
        <ContentRenderer blocks={section.content} />
        {section.subsections.map(sub => <div key={sub.id}><h2>{sub.title}</h2><ContentRenderer blocks={sub.content} /></div>)}
      </section>)}
      {/* Form */}
      <WorksheetPageClient worksheet={worksheet} />

      {/* Footer navigation */}
      <div className="mt-10 flex flex-wrap items-center justify-between gap-3 border-t border-border pt-6 text-sm">
        <Link href={`/course/${chapterSlug}`} className="text-muted-foreground hover:text-foreground">
          → بازگشت به فصل {westernToPersian(worksheet.chapterId)}
        </Link>
        {nextWs && (
          <Link href={`/workbook/${nextWs.id}`} className="rounded-lg border border-border px-4 py-2 transition-colors hover:bg-secondary/40">
            برگه بعدی: {nextWs.id} ←
          </Link>
        )}
      </div>
    </div>
  );
}
