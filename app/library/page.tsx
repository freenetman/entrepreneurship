import type { Metadata } from 'next';
import { getGlossary, getReferences, getAllChapterMetas, getBookGuide, getManifest } from '@/lib/content';
import { SourceGuide } from '@/components/course/source-guide';
import { DownloadCard } from '@/components/library/download-card';
import { LibraryPageClient } from './page-client';

export const metadata: Metadata = {
  alternates: { canonical: "/library" },
  title: 'کتابخانه',
  description: 'دانلود کتاب و دفتر تمرین، واژه‌نامه و منابع مطالعاتی دوره جامع کارآفرینی.',
};

function westernToPersian(num: number): string {
  return String(num).replace(/[0-9]/g, (d) => '۰۱۲۳۴۵۶۷۸۹'[parseInt(d)]);
}

export default function LibraryPage() {
  const version = getManifest().contentVersion.replace(/[0-9]/g, d => '۰۱۲۳۴۵۶۷۸۹'[Number(d)]);
  const glossary = getGlossary();
  const references = getReferences();
  const chapterMetas = getAllChapterMetas();

  // Group references by chapter
  const refsByChapter = new Map<number, typeof references>();
  references.forEach((ref) => {
    if (!refsByChapter.has(ref.chapterId)) refsByChapter.set(ref.chapterId, []);
    refsByChapter.get(ref.chapterId)!.push(ref);
  });

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
      <h1 className="mb-3 text-3xl font-bold text-foreground">کتابخانه</h1>
      <p className="mb-10 text-sm text-muted-foreground">نسخه {version}</p>

      {/* Downloads */}
      <section className="mb-12" aria-labelledby="downloads-heading">
        <h2 id="downloads-heading" className="mb-5 text-xl font-bold text-foreground">دانلود منابع</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <DownloadCard
            title="کتاب جامع کارآفرینی"
            description="متن کامل شانزده فصل دوره آموزشی کارآفرینی به زبان فارسی."
            filename="book.docx"
            fileType="DOCX"
            href="/downloads/book.docx"
          />
          <DownloadCard
            title="دفتر تمرین جامع"
            description="تمام برگه‌های تمرین، پروژه‌های فصل و تمرین‌های یکپارچه."
            filename="workbook.docx"
            fileType="DOCX"
            href="/downloads/workbook.docx"
          />
        </div>
        <p className="mt-3 text-xs text-muted-foreground">
          فایل‌های دانلود برای استفاده آموزشی و شخصی آزاد هستند. برای استفاده تجاری با صاحب پروژه تماس بگیرید.
        </p>
      </section>

      <section className="mb-12">
        <h2 className="mb-5 text-xl font-bold">راهنما و پیوست‌های کتاب</h2>
        <SourceGuide sections={getBookGuide()} />
      </section>
      {/* Glossary */}
      <section className="mb-12">
        <LibraryPageClient terms={glossary} />
      </section>

      {/* References */}
      {references.length > 0 && (
        <section id="references" aria-labelledby="refs-heading">
          <h2 id="refs-heading" className="mb-5 text-xl font-bold text-foreground">منابع و مراجع</h2>
          <div className="space-y-3">
            {chapterMetas.map((ch) => {
              const chRefs = refsByChapter.get(ch.id) ?? [];
              if (chRefs.length === 0) return null;
              return (
                <details key={ch.id} className="rounded-xl border border-border">
                  <summary className="cursor-pointer select-none rounded-xl px-4 py-3 text-sm font-medium text-foreground hover:bg-secondary/40">
                    فهرست منابع مشترک — {westernToPersian(chRefs.length)} منبع
                  </summary>
                  <ul className="divide-y divide-border border-t border-border">
                    {chRefs.map((ref) => (
                      <li key={ref.id} className="px-4 py-3">
                        <p className="text-sm font-medium text-foreground">{ref.title}</p>
                        {ref.author && (
                          <p className="mt-0.5 text-xs text-muted-foreground">{ref.author}{ref.year ? ` (${westernToPersian(ref.year)})` : ''}</p>
                        )}
                        {ref.url && (
                          <a href={ref.url} target="_blank" rel="noreferrer noopener" className="mt-1 block text-xs text-primary hover:underline" dir="ltr">
                            {ref.url}
                          </a>
                        )}
                      </li>
                    ))}
                  </ul>
                </details>
              );
            })}
          </div>
        </section>
      )}

      {references.length === 0 && (
        <section>
          <h2 className="mb-3 text-xl font-bold text-foreground">منابع و مراجع</h2>
          <p className="text-sm text-muted-foreground">منابع در نسخه بعدی اضافه خواهند شد.</p>
        </section>
      )}
    </div>
  );
}
