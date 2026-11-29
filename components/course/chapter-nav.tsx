import Link from 'next/link';

interface Props {
  prevSlug?: string;
  nextSlug?: string;
  prevTitle?: string;
  nextTitle?: string;
}

export function ChapterNav({ prevSlug, nextSlug, prevTitle, nextTitle }: Props) {
  return (
    <nav aria-label="ناوبری فصل‌ها" className="mt-12 flex flex-col gap-3 border-t border-border pt-8 sm:flex-row sm:justify-between">
      {prevSlug ? (
        <Link
          href={`/course/${prevSlug}`}
          className="group flex max-w-xs flex-col gap-1 rounded-xl border border-border p-4 transition-colors hover:border-primary/40 hover:bg-secondary/40"
        >
          <span className="flex items-center gap-2 text-xs text-muted-foreground">
            <span aria-hidden>→</span>
            فصل قبلی
          </span>
          <span className="text-sm font-medium text-foreground line-clamp-2">{prevTitle}</span>
        </Link>
      ) : (
        <div />
      )}

      {nextSlug ? (
        <Link
          href={`/course/${nextSlug}`}
          className="group flex max-w-xs flex-col gap-1 rounded-xl border border-border p-4 text-end transition-colors hover:border-primary/40 hover:bg-secondary/40 sm:ms-auto"
        >
          <span className="flex items-center justify-end gap-2 text-xs text-muted-foreground">
            فصل بعدی
            <span aria-hidden>←</span>
          </span>
          <span className="text-sm font-medium text-foreground line-clamp-2">{nextTitle}</span>
        </Link>
      ) : (
        <div />
      )}
    </nav>
  );
}
