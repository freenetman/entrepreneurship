'use client';

import Link from 'next/link';
import type { ChapterMeta } from '@/lib/types';
import type { ReadingProgress, WorksheetStatus } from '@/lib/db';
import { calcChapterProgress } from '@/lib/progress';

interface Props {
  chapter: ChapterMeta;
  readingProgress?: ReadingProgress;
  worksheetStatuses: WorksheetStatus[];
}

function westernToPersian(num: number): string {
  return String(Math.round(num)).replace(/[0-9]/g, (d) => '۰۱۲۳۴۵۶۷۸۹'[parseInt(d)]);
}

export function ChapterProgressRow({ chapter, readingProgress, worksheetStatuses }: Props) {
  const readPct = readingProgress
    ? calcChapterProgress(readingProgress.visitedSectionIds.length, readingProgress.totalSections)
    : 0;

  const wsTotal = chapter.worksheetCount;
  const wsCompleted = worksheetStatuses.filter((s) => s.isComplete).length;

  return (
    <div className="flex flex-col gap-3 rounded-xl border border-border bg-card p-4 sm:flex-row sm:items-center sm:gap-4">
      {/* Chapter badge */}
      <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-primary/10 text-sm font-bold text-primary">
        {westernToPersian(chapter.id)}
      </span>

      {/* Info */}
      <div className="flex-1 min-w-0">
        <Link
          href={`/course/${chapter.slug}`}
          className="block text-sm font-medium text-foreground hover:text-primary line-clamp-1"
        >
          {chapter.title.replace(/^فصل\s+\S+:\s*/, '')}
        </Link>
        <div className="mt-2 flex flex-wrap items-center gap-3">
          {/* Reading bar */}
          <div className="flex items-center gap-2">
            <div className="h-1.5 w-24 overflow-hidden rounded-full bg-secondary" role="progressbar" aria-valuenow={readPct} aria-valuemin={0} aria-valuemax={100}>
              <div
                className="h-full rounded-full bg-primary transition-all duration-300"
                style={{ width: `${readPct}%` }}
              />
            </div>
            <span className="text-xs text-muted-foreground">{westernToPersian(readPct)}٪</span>
          </div>
          {/* Worksheet count */}
          {wsTotal > 0 && (
            <span className="text-xs text-muted-foreground">
              {westernToPersian(wsCompleted)}/{westernToPersian(wsTotal)} برگه
            </span>
          )}
        </div>
      </div>

      {/* CTA */}
      <Link
        href={readingProgress?.lastSectionId
          ? `/course/${chapter.slug}#${readingProgress.lastSectionId}`
          : `/course/${chapter.slug}`}
        className="shrink-0 rounded-lg border border-border px-3 py-1.5 text-xs text-muted-foreground transition-colors hover:bg-secondary/40 hover:text-foreground"
      >
        {readPct > 0 ? 'ادامه' : 'شروع'} ←
      </Link>
    </div>
  );
}
