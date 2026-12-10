import Link from 'next/link';
import type { ChapterLearningSummary } from '@/lib/learning-summary';
import { getLearningStation } from '@/lib/learning-route';
import { toPersianNumber as fa } from '@/lib/reading-units';
import { LearningProgressBar } from './learning-progress-bar';

export function ChapterProgressRow({ summary }: { summary: ChapterLearningSummary }) {
  const { chapter, reading, exercises, readingHref, practiceHref, hasReadingHistory } = summary;
  const station = getLearningStation(chapter.id);
  const titleId = `learning-chapter-title-${chapter.id}`;

  return (
    <article className="learning-chapter-card" data-learning-chapter={chapter.id} data-learning-stage={station.id} aria-labelledby={titleId}>
      <header className="learning-chapter-heading">
        <span className="learning-chapter-badge">فصل {fa(chapter.id)}</span>
        <h4 id={titleId}><Link href={readingHref}>{chapter.title}</Link></h4>
      </header>
      <div className="learning-chapter-measures">
        <div className="learning-chapter-measure">
          <strong>مطالعه</strong>
          <p>{fa(reading.completed)} از {fa(reading.total)} بخش خوانده‌شده</p>
          <LearningProgressBar completed={reading.completed} total={reading.total} label={`مطالعه‌ی فصل ${fa(chapter.id)}`} unit="بخش خوانده‌شده" />
          <small>{reading.remaining ? `${fa(reading.remaining)} بخش باقی‌مانده` : 'مطالعه‌ی فصل کامل شده'}</small>
        </div>
        <div className="learning-chapter-measure">
          <strong>تمرین</strong>
          <p>{fa(exercises.completed)} از {fa(exercises.total)} تمرین تکمیل‌شده</p>
          <LearningProgressBar completed={exercises.completed} total={exercises.total} started={exercises.inProgress} label={`تمرین‌های فصل ${fa(chapter.id)}`} unit="تمرین تکمیل‌شده" />
          <small>{exercises.remaining ? `${fa(exercises.remaining)} تمرین باقی‌مانده${exercises.inProgress ? ` | ${fa(exercises.inProgress)} در حال انجام` : ''}` : 'تمرین‌های فصل کامل شده'}</small>
        </div>
      </div>
      <footer className="learning-chapter-actions">
        <Link href={readingHref} className="learning-chapter-reading-link">{reading.remaining === 0 ? 'مرور درس‌ها' : hasReadingHistory ? 'ادامه‌ی مطالعه' : 'شروع مطالعه'}<span aria-hidden="true">←</span></Link>
        <Link href={practiceHref} className="learning-chapter-practice-link">{exercises.remaining === 0 ? 'مرور تمرین‌ها' : exercises.inProgress > 0 ? 'ادامه‌ی تمرین' : 'باز کردن تمرین‌ها'}<span aria-hidden="true">←</span></Link>
      </footer>
    </article>
  );
}
