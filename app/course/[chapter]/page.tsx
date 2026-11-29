import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { getAllChapterMetas, getChapter } from '@/lib/content';
import { ContentRenderer } from '@/components/course/content-renderer';
import { ChapterTOC } from '@/components/course/chapter-toc';
import { ChapterNav } from '@/components/course/chapter-nav';
import { ReadingTracker } from '@/components/course/reading-tracker';

interface Props {
  params: Promise<{ chapter: string }>;
}

export async function generateStaticParams() {
  const metas = getAllChapterMetas();
  return metas.map((m) => ({ chapter: m.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { chapter: slug } = await params;
  const chapter = getChapter(slug);
  if (!chapter) return { title: 'فصل یافت نشد' };
  return {
    alternates: { canonical: `/course/${chapter.slug}` },
    title: chapter.title,
    description: chapter.description,
    openGraph: {
      title: `${chapter.title} | دانش برای ساختن`,
      description: chapter.description,
    },
  };
}

function westernToPersian(num: number): string {
  return String(num).replace(/[0-9]/g, (d) => '۰۱۲۳۴۵۶۷۸۹'[parseInt(d)]);
}

export default async function ChapterPage({ params }: Props) {
  const { chapter: slug } = await params;
  const chapter = getChapter(slug);
  if (!chapter) notFound();

  const prevChapter = chapter.prevChapterSlug ? getChapter(chapter.prevChapterSlug) : null;
  const nextChapter = chapter.nextChapterSlug ? getChapter(chapter.nextChapterSlug) : null;
  const sectionIds = chapter.sections.map((s) => s.id);

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <ReadingTracker chapterId={chapter.id} sectionIds={sectionIds} />

      {/* Breadcrumb */}
      <nav aria-label="مسیر" className="mb-6 flex items-center gap-2 text-sm text-muted-foreground">
        <Link href="/" className="hover:text-foreground">خانه</Link>
        <span aria-hidden>/</span>
        <Link href="/course" className="hover:text-foreground">دوره</Link>
        <span aria-hidden>/</span>
        <span className="text-foreground">فصل {westernToPersian(chapter.id)}</span>
      </nav>

      {/* Chapter header */}
      <div className="mb-8">
        <div className="mb-3 flex items-center gap-3">
          <span className="grid h-10 w-10 place-items-center rounded-xl bg-primary/10 text-lg font-bold text-primary">
            {westernToPersian(chapter.id)}
          </span>
          {chapter.estimatedReadMinutes && (
            <span className="text-sm text-muted-foreground">
              ~{westernToPersian(chapter.estimatedReadMinutes)} دقیقه
            </span>
          )}
        </div>
        <h1 className="mb-3 text-2xl font-bold leading-tight text-foreground sm:text-3xl">
          {chapter.title}
        </h1>
        {chapter.subtitle && (
          <p className="text-lg text-muted-foreground">{chapter.subtitle}</p>
        )}
        {chapter.description && (
          <p className="mt-2 text-base leading-7 text-muted-foreground">{chapter.description}</p>
        )}

        {/* Learning objectives */}
        {chapter.learningObjectives.length > 0 && (
          <details className="mt-5 rounded-xl border border-border">
            <summary className="cursor-pointer select-none rounded-xl px-4 py-3 text-sm font-medium text-foreground hover:bg-secondary/40">
              اهداف یادگیری این فصل ({westernToPersian(chapter.learningObjectives.length)} هدف)
            </summary>
            <ul className="px-4 pb-4 pt-2 space-y-2">
              {chapter.learningObjectives.map((obj, i) => (
                <li key={i} className="flex items-start gap-2 text-sm leading-6 text-muted-foreground">
                  <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-primary" aria-hidden />
                  {obj.text}
                </li>
              ))}
            </ul>
          </details>
        )}
      </div>

      {/* Two-column layout on large screens */}
      <div className="lg:grid lg:grid-cols-[1fr_260px] lg:gap-10">
        {/* Main content */}
        <article>
          {chapter.sections.map((section) => (
            <section key={section.id} id={section.id} className="mb-10 scroll-mt-24">
              <h2 className="mb-4 text-xl font-bold text-foreground border-b border-border pb-3">
                {section.title}
              </h2>
              <ContentRenderer blocks={section.content} />

              {section.subsections.map((sub) => (
                <div key={sub.id} id={sub.id} className="mt-6 scroll-mt-24">
                  <h3 className="mb-3 text-lg font-semibold text-foreground">{sub.title}</h3>
                  <ContentRenderer blocks={sub.content} />
                </div>
              ))}
            </section>
          ))}

          {/* Chapter project */}
          {chapter.project && (
            <section className="mt-10 rounded-2xl border border-primary/20 bg-primary/5 p-6">
              <div className="mb-3 flex items-center gap-2">
                <span className="rounded-lg bg-primary/15 px-2.5 py-0.5 text-xs font-bold text-primary">
                  {chapter.project.id}
                </span>
                <h2 className="text-lg font-bold text-foreground">پروژه فصل</h2>
              </div>
              <h3 className="mb-2 font-semibold text-foreground">{chapter.project.title}</h3>
              <p className="mb-4 text-sm leading-6 text-muted-foreground">{chapter.project.description}</p>
              {chapter.project.deliverables.length > 0 && (
                <div>
                  <p className="mb-2 text-sm font-medium text-foreground">خروجی‌های مورد انتظار:</p>
                  <ul className="space-y-1">
                    {chapter.project.deliverables.map((d, i) => (
                      <li key={i} className="flex items-start gap-2 text-sm leading-6 text-muted-foreground">
                        <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-primary" aria-hidden />
                        {d}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </section>
          )}

          {/* Related worksheets */}
          {chapter.worksheets.length > 0 && (
            <section className="mt-8">
              <h2 className="mb-4 text-lg font-bold text-foreground">برگه‌های تمرین این فصل</h2>
              <div className="grid gap-3 sm:grid-cols-2">
                {chapter.worksheets.slice(0, 6).map((ws) => (
                  <Link
                    key={ws.id}
                    href={`/workbook/${ws.id}`}
                    className="flex items-center justify-between gap-3 rounded-xl border border-border p-3.5 text-sm transition-colors hover:border-primary/40 hover:bg-secondary/40"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span className={`shrink-0 rounded-md px-2 py-0.5 text-xs font-medium ${
                        ws.category === 'core' ? 'bg-primary/10 text-primary' :
                        ws.category === 'advanced' ? 'bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300' :
                        'bg-secondary text-muted-foreground'
                      }`}>
                        {ws.id}
                      </span>
                      <span className="truncate text-foreground">{ws.title}</span>
                    </div>
                    <span aria-hidden className="shrink-0 text-muted-foreground">←</span>
                  </Link>
                ))}
                {chapter.worksheets.length > 6 && (
                  <Link
                    href={`/workbook?chapter=${chapter.id}`}
                    className="flex items-center justify-center rounded-xl border border-dashed border-border p-3.5 text-sm text-muted-foreground transition-colors hover:bg-secondary/40"
                  >
                    +{westernToPersian(chapter.worksheets.length - 6)} برگه دیگر
                  </Link>
                )}
              </div>
            </section>
          )}

          <ChapterNav
            prevSlug={chapter.prevChapterSlug}
            nextSlug={chapter.nextChapterSlug}
            prevTitle={prevChapter?.title}
            nextTitle={nextChapter?.title}
          />
        </article>

        {/* Sidebar TOC */}
        <aside className="hidden lg:block" aria-label="فهرست بخش‌های فصل">
          <ChapterTOC sections={chapter.sections} />
        </aside>
      </div>
    </div>
  );
}
