import { useId } from 'react';
import Link from 'next/link';
import { getAllChapterMetas } from '@/lib/content';
import { learningStations } from '@/lib/learning-route';
import { getChapterSeo } from '@/lib/seo-copy';
import { LearningAtlasNavigation } from './learning-atlas-navigation';
import './learning-atlas.css';

const fa = (number: number) => String(number).replace(/\d/g, (digit) => '۰۱۲۳۴۵۶۷۸۹'[Number(digit)]);
const steps = ['گام اول', 'گام دوم', 'گام سوم', 'گام چهارم'];

/** One server-rendered chapter index; native disclosures also work without JavaScript. */
export function LearningAtlas({ variant = 'home', className = '' }: { variant?: 'home' | 'course'; className?: string }) {
  const chapters = getAllChapterMetas();
  const groupName = `learning-atlas-${useId()}`;
  const Heading = variant === 'course' ? 'h2' : 'h3';
  const ChapterHeading = variant === 'course' ? 'h3' : 'h4';

  return (
    <nav className={`learning-atlas learning-atlas--${variant} ${className}`} aria-label="فصل‌های دوره به ترتیب یادگیری">
      <LearningAtlasNavigation />
      <ol className="learning-stages">
        {learningStations.map((station, index) => (
          <li key={station.id}>
            <details id={station.id} name={groupName} className="learning-stage" open={variant === 'course' && index === 0}>
              <summary className="learning-stage-summary">
                <Heading className="learning-stage-heading">
                  <span className="learning-stage-step">{steps[index]}</span>
                  <span className="learning-stage-title">{station.title}</span>
                </Heading>
                <span className="learning-stage-question">{station.question}</span>
                <span className="learning-stage-toggle" aria-hidden="true">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d="m6 9 6 6 6-6" /></svg>
                </span>
              </summary>
              <div className="learning-stage-content">
                <p className="learning-stage-description">{station.description}</p>
                <ol className="learning-stage-chapters" start={station.first} aria-label={`فصل‌های ${station.title}`}>
                  {chapters.filter((chapter) => chapter.id >= station.first && chapter.id <= station.last).map((chapter) => (
                    <li key={chapter.id}>
                      <Link href={`/course/${chapter.slug}`} className="learning-chapter-link" prefetch={false}>
                        <span className="learning-chapter-number">فصل {fa(chapter.id)}</span>
                        <div className="learning-chapter-copy">
                          <ChapterHeading>{getChapterSeo(chapter).title}</ChapterHeading>
                          <span className="learning-chapter-meta">
                            {chapter.estimatedReadMinutes ? <span>{fa(chapter.estimatedReadMinutes)} دقیقه مطالعه</span> : null}
                            <span>{fa(chapter.worksheetCount)} برگه‌ی تمرین</span>
                          </span>
                        </div>
                        <svg className="learning-chapter-arrow" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M19 12H5m6-6-6 6 6 6" /></svg>
                      </Link>
                    </li>
                  ))}
                </ol>
              </div>
            </details>
          </li>
        ))}
      </ol>
    </nav>
  );
}
