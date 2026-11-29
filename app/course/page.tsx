import type { Metadata } from 'next';
import Link from 'next/link';
import { getAllChapterMetas } from '@/lib/content';
import { Badge } from '@/components/ui';

export const metadata: Metadata = {
  alternates: { canonical: "/course" },
  title: 'سرفصل دوره',
  description: 'شانزده فصل برای یادگیری کارآفرینی از شناخت فرصت تا تدوین برنامه کسب‌وکار.',
  openGraph: {
    title: 'سرفصل دوره | دانش برای ساختن',
    description: 'شانزده فصل برای یادگیری کارآفرینی از شناخت فرصت تا تدوین برنامه کسب‌وکار.',
  },
};

const PART_LABELS: Record<number, { label: string; color: string }> = {
  1: { label: 'بخش اول', color: 'bg-blue-100 text-blue-800 dark:bg-blue-900/40 dark:text-blue-300' },
  2: { label: 'بخش دوم', color: 'bg-green-100 text-green-800 dark:bg-green-900/40 dark:text-green-300' },
};

function chapterPart(id: number): 1 | 2 {
  return id <= 8 ? 1 : 2;
}

function westernToPersian(num: number): string {
  return String(num).replace(/[0-9]/g, (d) => '۰۱۲۳۴۵۶۷۸۹'[parseInt(d)]);
}

export default function CoursePage() {
  const chapters = getAllChapterMetas();

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      {/* Header */}
      <div className="mb-10 max-w-2xl">
        <Badge variant="secondary" className="mb-4">دوره جامع کارآفرینی</Badge>
        <h1 className="mb-3 text-3xl font-bold leading-tight text-foreground sm:text-4xl">
          شانزده فصل، یک مسیر پیوسته
        </h1>
        <p className="text-lg leading-8 text-muted-foreground">
          از شناخت ایده و فرصت تا تدوین برنامه کسب‌وکار کامل — هر فصل یک گام عملی در مسیر کارآفرینی واقعی.
        </p>
        <div className="mt-6 flex flex-wrap gap-6 text-sm text-muted-foreground">
          <span className="flex items-center gap-2">
            <span className="h-2 w-2 rounded-full bg-primary" aria-hidden />
            ۱۶ فصل آموزشی
          </span>
          <span className="flex items-center gap-2">
            <span className="h-2 w-2 rounded-full bg-primary" aria-hidden />
            ۲۸۰ برگه تمرین
          </span>
          <span className="flex items-center gap-2">
            <span className="h-2 w-2 rounded-full bg-primary" aria-hidden />
            ۱۶ پروژه فصل
          </span>
        </div>
      </div>

      {/* Part 1 */}
      {[1, 2].map((part) => {
        const partChapters = chapters.filter((ch) => chapterPart(ch.id) === part);
        return (
          <section key={part} className="mb-12">
            <div className="mb-6 flex items-center gap-3">
              <h2 className="text-xl font-bold text-foreground">
                {part === 1 ? 'فصل‌های ۱ تا ۸ — کشف و اعتبارسنجی' : 'فصل‌های ۹ تا ۱۶ — ساختن و رشد'}
              </h2>
              <span className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${PART_LABELS[part].color}`}>
                {PART_LABELS[part].label}
              </span>
            </div>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {partChapters.map((ch) => (
                <Link
                  key={ch.id}
                  href={`/course/${ch.slug}`}
                  className="group flex flex-col gap-3 rounded-2xl border border-border bg-card p-5 transition-all hover:border-primary/40 hover:shadow-sm"
                >
                  <div className="flex items-start justify-between">
                    <span className="grid h-9 w-9 place-items-center rounded-xl bg-primary/10 text-sm font-bold text-primary">
                      {westernToPersian(ch.id)}
                    </span>
                    <span className="text-xs text-muted-foreground">
                      {ch.estimatedReadMinutes ? `~${westernToPersian(ch.estimatedReadMinutes)} دقیقه` : ''}
                    </span>
                  </div>
                  <div>
                    <h3 className="mb-1 text-sm font-semibold leading-6 text-foreground line-clamp-2 group-hover:text-primary">
                      {ch.title.replace(/^فصل\s+\S+:\s*/, '')}
                    </h3>
                    <p className="text-xs leading-5 text-muted-foreground line-clamp-2">{ch.description}</p>
                  </div>
                  <div className="mt-auto flex items-center justify-between pt-1">
                    <span className="text-xs text-muted-foreground">{westernToPersian(ch.worksheetCount)} برگه</span>
                    <span className="text-xs text-primary">مطالعه ←</span>
                  </div>
                </Link>
              ))}
            </div>
          </section>
        );
      })}

      {/* CTA */}
      <div className="mt-6 rounded-2xl border border-primary/20 bg-primary/5 p-6 text-center">
        <p className="mb-4 text-muted-foreground">برای شروع یادگیری، فصل اول را باز کنید یا دفتر تمرین را مرور کنید.</p>
        <div className="flex flex-wrap justify-center gap-3">
          <Link href="/course/chapter-01" className="rounded-xl bg-primary px-5 py-2.5 text-sm font-medium text-primary-foreground transition-opacity hover:opacity-90">
            شروع از فصل اول
          </Link>
          <Link href="/workbook" className="rounded-xl border border-border px-5 py-2.5 text-sm text-foreground transition-colors hover:bg-secondary">
            دفتر تمرین
          </Link>
        </div>
      </div>
    </div>
  );
}
