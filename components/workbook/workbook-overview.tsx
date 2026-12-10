import Link from 'next/link';
import { getLearningStation } from '@/lib/learning-route';
import { toPersianNumber as fa } from '@/lib/reading-units';
import { worksheetLabel } from '@/lib/workbook-presentation';
import type { WorkbookSummary } from '@/lib/workbook-summary';

export type WorkbookProgressState = 'loading' | 'ready' | 'error';

export function WorkbookOverview({ summary, progressState, onRetry, onBrowseAll }: {
  summary: WorkbookSummary;
  progressState: WorkbookProgressState;
  onRetry: () => void;
  onBrowseAll: () => void;
}) {
  const ready = progressState === 'ready';
  const { totals, resume } = summary;
  const station = resume ? getLearningStation(resume.worksheet.chapterId) : undefined;
  const count = (value: number) => ready ? fa(value) : '—';
  return <section className="workbook-overview" data-workbook-overview data-progress-state={progressState} aria-label="مسیر تمرین‌های شما">
    <div className="workbook-workspace">
      <section className="workbook-resume" data-learning-stage={ready ? station?.id : undefined} aria-labelledby="workbook-resume-title">
        <div className="workbook-resume-copy">
          <p className="workbook-resume-kicker">{ready ? resume ? `${resume.state === 'started' ? 'ادامه‌ی تمرین' : 'گام بعدی شما'} | فصل ${fa(resume.worksheet.chapterId)} | ${worksheetLabel(resume.worksheet.id)}` : 'تمرین‌های دوره کامل شده' : 'از اینجا ادامه بدهید'}</p>
          <h2 id="workbook-resume-title">{ready ? resume ? resume.worksheet.title : 'همه‌ی تمرین‌ها را تکمیل کرده‌اید.' : 'تمرین‌هایتان را به تصمیم تبدیل کنید.'}</h2>
          <p>{ready ? resume ? station?.title : 'پاسخ‌ها را مرور کنید و تصمیم‌هایتان را به‌روز کنید.' : progressState === 'loading' ? 'در حال خواندن وضعیت تمرین‌ها...' : 'وضعیت ذخیره‌شده باز نشد. تمرین‌ها همچنان در دسترس‌اند.'}</p>
        </div>
        <div className="workbook-resume-actions">
          <Link className="workbook-resume-link" data-workbook-resume href={ready && resume ? resume.href : '#workbook-filters'} onClick={ready && !resume ? event => { event.preventDefault(); onBrowseAll(); } : undefined}>{ready && resume ? resume.state === 'started' ? 'ادامه بده!' : 'شروع کن!' : ready ? 'مرور تمرین‌ها' : 'انتخاب تمرین'}<span aria-hidden="true">←</span></Link>
          {progressState === 'error' && <button type="button" className="workbook-retry" onClick={onRetry}>دوباره تلاش کن</button>}
        </div>
      </section>
      <section className="workbook-progress-summary" data-workbook-totals aria-labelledby="workbook-progress-title" aria-busy={progressState === 'loading'}>
        <div className="workbook-progress-heading"><h2 id="workbook-progress-title">وضعیت تمرین‌های شما</h2><Link href="/my-learning">پیشرفت من<span aria-hidden="true">←</span></Link></div>
        <dl className="workbook-progress-counts">
          <div><dt>تکمیل‌شده</dt><dd data-workbook-count="complete">{count(totals.completed)}</dd></div>
          <div><dt>در حال انجام</dt><dd data-workbook-count="started">{count(totals.inProgress)}</dd></div>
          <div><dt>شروع‌نشده</dt><dd data-workbook-count="new">{count(totals.notStarted)}</dd></div>
        </dl>
        {ready && <>
          <div className="workbook-progress-track" role="progressbar" aria-label="تمرین‌های تکمیل‌شده" aria-valuemin={0} aria-valuemax={totals.total || 1} aria-valuenow={totals.completed} aria-valuetext={`${fa(totals.completed)} از ${fa(totals.total)} تمرین تکمیل‌شده`}>
            <span className="workbook-progress-complete" style={{ width: `${totals.total ? totals.completed / totals.total * 100 : 0}%` }} />
            <span className="workbook-progress-started" style={{ width: `${totals.total ? totals.inProgress / totals.total * 100 : 0}%` }} />
          </div>
          <p data-workbook-remaining>{fa(totals.remaining)} تمرین باقی‌مانده از {fa(totals.total)} تمرین</p>
        </>}
        {!ready && <p>{progressState === 'loading' ? 'وضعیت ذخیره‌شده در حال بارگذاری است.' : 'برای دیدن پیشرفت، بارگذاری را دوباره امتحان کنید.'}</p>}
      </section>
    </div>
  </section>;
}
