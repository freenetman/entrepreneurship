'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import type { ReadingProgress, WorksheetStatus } from '@/lib/db';
import { buildLearningSummary, type LearningChapterMeta } from '@/lib/learning-summary';
import { getLearningStation, learningStations } from '@/lib/learning-route';
import { readRecentReadingLocation, type SavedReadingLocation } from '@/lib/reading-location';
import { toPersianNumber as fa } from '@/lib/reading-units';
import { DiscoveryIcon } from '@/components/site';
import { ChapterProgressRow } from './chapter-progress-row';
import { LearningProgressBar } from './learning-progress-bar';
import { LearningDataNotice } from './learning-data-notice';

const steps = ['گام اول', 'گام دوم', 'گام سوم', 'گام چهارم'];

export function LearningDashboard({ chapters }: { chapters: LearningChapterMeta[] }) {
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [readingProgresses, setReadingProgresses] = useState<ReadingProgress[]>([]);
  const [worksheetStatuses, setWorksheetStatuses] = useState<WorksheetStatus[]>([]);
  const [locations, setLocations] = useState<Record<number, string>>({});
  const [recentLocation, setRecentLocation] = useState<SavedReadingLocation | null>(null);

  useEffect(() => {
    let active = true;
    let revision = 0;
    const load = async () => {
      const current = ++revision;
      try {
        const { getAllReadingProgress, getAllWorksheetStatuses } = await import('@/lib/db');
        const [reading, exercises] = await Promise.all([getAllReadingProgress(), getAllWorksheetStatuses()]);
        const saved: Record<number, string> = {};
        try {
          for (const chapter of chapters) {
            const anchor = localStorage.getItem(`learning-location:${chapter.id}`);
            if (anchor) saved[chapter.id] = anchor;
          }
        } catch { /* IndexedDB progress remains a valid fallback. */ }
        if (!active || current !== revision) return;
        setReadingProgresses(reading);
        setWorksheetStatuses(exercises);
        setLocations(saved);
        setRecentLocation(readRecentReadingLocation());
        setLoadError(false);
      } catch {
        if (active && current === revision) setLoadError(true);
      } finally {
        if (active && current === revision) setLoading(false);
      }
    };
    void load();
    window.addEventListener('focus', load);
    window.addEventListener('pageshow', load);
    return () => { active = false; window.removeEventListener('focus', load); window.removeEventListener('pageshow', load); };
  }, [chapters, attempt]);

  if (loading) return <p className="learning-progress-loading" role="status">در حال بارگذاری پیشرفت...</p>;

  if (loadError) return (
    <div className="learning-progress-error" role="status">
      <h2>پیشرفت ذخیره‌شده در دسترس نیست</h2>
      <p>خواندن داده‌های یادگیری در این مرورگر ممکن نشد. مطالعه‌ی دوره همچنان در دسترس است.</p>
      <div className="learning-error-actions">
        <button type="button" className="learning-action learning-action-primary" onClick={() => { setLoading(true); setAttempt(value => value + 1); }}>دوباره تلاش کن</button>
        <Link href="/#learning-path" className="learning-action">رفتن به درس‌ها</Link>
      </div>
      <LearningDataNotice />
    </div>
  );

  const summary = buildLearningSummary({ chapters, readingProgresses, worksheetStatuses, locations, recentLocation });
  const { reading, exercises, resume, practice } = summary;
  const station = resume ? getLearningStation(resume.chapter.id) : null;

  return (
    <div className="learning-dashboard" data-learning-dashboard>
      <section className="learning-resume" data-learning-stage={station?.id} aria-labelledby="learning-resume-title">
        <div className="learning-resume-copy">
          <p className="learning-resume-kicker">{station ? `${steps[learningStations.indexOf(station)]} | ${station.title}` : 'مطالعه‌ی دوره کامل شده'}</p>
          <h2 id="learning-resume-title">{resume ? `فصل ${fa(resume.chapter.id)}: ${resume.chapter.title}` : 'همه‌ی درس‌ها را خوانده‌اید.'}</h2>
          <p>{resume ? `${resume.hasHistory ? 'ادامه از' : 'شروع با'}: ${resume.unitTitle}` : exercises.remaining ? `${fa(exercises.remaining)} تمرین باقی مانده؛ آموخته‌هایتان را به کار ببندید.` : 'می‌توانید درس‌ها و پاسخ تمرین‌ها را مرور کنید.'}</p>
        </div>
        <div className="learning-resume-actions">
          <Link className="learning-action learning-action-primary learning-resume-link" href={resume?.href ?? '/#learning-path'}>{resume ? resume.hasHistory ? 'ادامه بده!' : 'شروع کن!' : 'مرور درس‌ها'}<span aria-hidden="true">←</span></Link>
          {practice && <Link className="learning-action learning-resume-practice" href={practice.href}>{exercises.inProgress > 0 ? 'ادامه‌ی تمرین' : 'برو سراغ تمرین'}<span aria-hidden="true">←</span></Link>}
        </div>
      </section>

      <div className="learning-overview">
        <section className="learning-overview-card" data-learning-summary="reading" aria-labelledby="learning-reading-title">
          <header><span className="learning-overview-icon"><DiscoveryIcon name="book" /></span><h2 id="learning-reading-title">مطالعه‌ی درس‌ها</h2></header>
          <p className="learning-overview-count"><strong>{fa(reading.completed)}</strong> از {fa(reading.total)} بخش خوانده‌شده</p>
          <LearningProgressBar completed={reading.completed} total={reading.total} label="بخش‌های خوانده‌شده" unit="بخش خوانده‌شده" />
          <p className="learning-overview-remaining">{fa(reading.remaining)} بخش باقی‌مانده</p>
          <dl className="learning-overview-details">
            <div><dt>فصل کامل خوانده‌شده</dt><dd>{fa(reading.completedChapters)} از {fa(chapters.length)}</dd></div>
            <div><dt>فصل شروع‌شده</dt><dd>{fa(reading.startedChapters)}</dd></div>
          </dl>
        </section>
        <section className="learning-overview-card" data-learning-summary="exercises" aria-labelledby="learning-exercises-title">
          <header><span className="learning-overview-icon"><DiscoveryIcon name="practice" /></span><h2 id="learning-exercises-title">انجام تمرین‌ها</h2></header>
          <p className="learning-overview-count"><strong>{fa(exercises.completed)}</strong> از {fa(exercises.total)} تمرین تکمیل‌شده</p>
          <LearningProgressBar completed={exercises.completed} total={exercises.total} started={exercises.inProgress} label="تمرین‌های تکمیل‌شده" unit="تمرین تکمیل‌شده" />
          <p className="learning-overview-remaining">{fa(exercises.remaining)} تمرین باقی‌مانده</p>
          <dl className="learning-overview-details">
            <div><dt><span className="learning-status-mark" aria-hidden="true" />در حال انجام</dt><dd>{fa(exercises.inProgress)}</dd></div>
            <div><dt>شروع‌نشده</dt><dd>{fa(exercises.notStarted)}</dd></div>
          </dl>
        </section>
      </div>

      <section className="learning-chapters" aria-labelledby="learning-chapters-title">
        <div className="learning-chapters-heading"><h2 id="learning-chapters-title">پیشرفت فصل‌ها</h2><p>مطالعه و تمرین هر فصل، جدا از هم.</p></div>
        {learningStations.map((item, index) => {
          const rows = summary.chapters.filter(row => row.chapter.id >= item.first && row.chapter.id <= item.last);
          if (!rows.length) return null;
          return <section key={item.id} className="learning-progress-stage" data-learning-stage={item.id} aria-labelledby={`learning-progress-${item.id}`}>
            <header className="learning-progress-stage-heading">
              <span className="learning-progress-stage-icon"><DiscoveryIcon name={item.id} /></span>
              <h3 id={`learning-progress-${item.id}`}><span>{steps[index]}</span>{item.title}</h3>
              <span className="learning-progress-stage-range">فصل {fa(item.first)} تا {fa(item.last)}</span>
            </header>
            <div className="learning-chapter-grid">{rows.map(row => <ChapterProgressRow key={row.chapter.id} summary={row} />)}</div>
          </section>;
        })}
      </section>
      <LearningDataNotice />
    </div>
  );
}
