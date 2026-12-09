'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import type { ChapterMeta } from '@/lib/types';
import type { ReadingProgress, WorksheetStatus } from '@/lib/db';
import { ProgressRing } from './progress-ring';
import { ChapterProgressRow } from './chapter-progress-row';
import { calcWorksheetProgress } from '@/lib/progress';

interface Props {
  chapters: ChapterMeta[];
}

export function LearningDashboard({ chapters }: Props) {
  const [loading, setLoading] = useState(true);
  const [readingProgresses, setReadingProgresses] = useState<ReadingProgress[]>([]);
  const [worksheetStatuses, setWorksheetStatuses] = useState<WorksheetStatus[]>([]);

  useEffect(() => {
    const load = async () => {
      try {
        const { getAllReadingProgress, getAllWorksheetStatuses } = await import('@/lib/db');
        const [rp, ws] = await Promise.all([getAllReadingProgress(), getAllWorksheetStatuses()]);
        setReadingProgresses(rp);
        setWorksheetStatuses(ws);
      } catch {
        // IDB unavailable
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  const totalWorksheets = chapters.reduce((sum, ch) => sum + ch.worksheetCount, 0);
  const completedWorksheets = worksheetStatuses.filter((s) => s.isComplete).length;
  const chaptersStarted = readingProgresses.filter((p) => p.visitedSectionIds.length > 0).length;
  const overallPct = calcWorksheetProgress(completedWorksheets, totalWorksheets);

  function westernToPersian(num: number): string {
    return String(Math.round(num)).replace(/[0-9]/g, (d) => '۰۱۲۳۴۵۶۷۸۹'[parseInt(d)]);
  }

  if (loading) {
    return (
      <div className="py-16 text-center text-sm text-muted-foreground">در حال بارگذاری پیشرفت...</div>
    );
  }

  const hasData = chaptersStarted > 0 || completedWorksheets > 0;

  return (
    <div className="space-y-8">
      {!hasData && <p className="text-muted-foreground">هنوز یادگیری شروع نشده است. <Link href="/course/chapter-01" className="text-primary">شروع از فصل اول</Link></p>}
      {/* Overall stats */}
      <div className="grid gap-4 sm:grid-cols-[auto_1fr]">
        <div className="flex items-center justify-center sm:justify-start">
          <ProgressRing percent={overallPct} size={100} strokeWidth={9} />
        </div>
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
          <div className="rounded-xl border border-border bg-card p-4">
            <p className="text-2xl font-bold text-primary">{westernToPersian(chaptersStarted)}</p>
            <p className="text-xs text-muted-foreground">فصل شروع‌شده</p>
          </div>
          <div className="rounded-xl border border-border bg-card p-4">
            <p className="text-2xl font-bold text-primary">{westernToPersian(completedWorksheets)}</p>
            <p className="text-xs text-muted-foreground">برگه تکمیل‌شده</p>
          </div>
          <div className="rounded-xl border border-border bg-card p-4">
            <p className="text-2xl font-bold text-primary">{westernToPersian(totalWorksheets - completedWorksheets)}</p>
            <p className="text-xs text-muted-foreground">برگه باقی‌مانده</p>
          </div>
        </div>
      </div>

      {/* Chapter list */}
      <div>
        <h2 className="mb-4 text-lg font-bold text-foreground">پیشرفت فصل‌ها</h2>
        <div className="space-y-3">
          {chapters.map((chapter) => {
            const rp = readingProgresses.find((p) => p.chapterId === chapter.id);
            const wsForChapter = worksheetStatuses.filter((s) => {
              const match = s.worksheetId.match(/W-(\d+)-/);
              return match && parseInt(match[1]) === chapter.id;
            });
            return (
              <ChapterProgressRow
                key={chapter.id}
                chapter={chapter}
                readingProgress={rp}
                worksheetStatuses={wsForChapter}
              />
            );
          })}
        </div>
      </div>

    </div>
  );
}
