import { useId, type CSSProperties } from 'react';
import Link from 'next/link';
import { getAllChapterMetas } from '@/lib/content';
import { learningStations } from '@/lib/learning-route';
import { getChapterSeo } from '@/lib/seo-copy';
import './learning-atlas.css';

const fa = (number: number) => String(number).replace(/\d/g, (digit) => '۰۱۲۳۴۵۶۷۸۹'[Number(digit)]);
const stationHeights = [45, 72, 50, 22];

/** Server-rendered navigation; the route is decorative and never gates a chapter. */
export function LearningAtlas({ anchorBase = '/course', className = '' }: { anchorBase?: string; className?: string }) {
  const chapters = getAllChapterMetas();
  const routeId = useId();
  return (
    <nav className={`learning-atlas ${className}`} aria-label="ایستگاه‌های مسیر یادگیری">
      <svg className="atlas-route-line" viewBox="0 0 1000 100" preserveAspectRatio="none" fill="none" aria-hidden="true" focusable="false">
        <defs><linearGradient id={routeId} x1="0" y1="0" x2="1" y2="0"><stop stopColor="currentColor" stopOpacity="0" /><stop offset=".12" stopColor="currentColor" /><stop offset="1" stopColor="currentColor" /></linearGradient></defs>
        <path d="M875 45C787 45 710 72 625 72S451 50 375 50 205 6 125 22 45 50 0 62" stroke={`url(#${routeId})`} vectorEffect="non-scaling-stroke" />
      </svg>
      <ol className="atlas-stations">
        {learningStations.map((station, index) => (
          <li className="atlas-station" key={station.id} style={{ '--station-height': `${stationHeights[index]}%`, '--station-rise': `${(100 - stationHeights[index]) * .06}rem` } as CSSProperties}>
            <div className="atlas-station-copy">
              <Link className="atlas-station-link" href={`${anchorBase}#${station.id}`} prefetch={false}>
                <span className="atlas-station-range">فصل‌های {fa(station.first)} تا {fa(station.last)}</span>
                <span className="atlas-station-title">{station.title}</span>
              </Link>
              <p className="atlas-station-question">{station.question}</p>
              <ol className="atlas-chapter-links" aria-label={`فصل‌های ${station.title}`}>
                {chapters.filter((chapter) => chapter.id >= station.first && chapter.id <= station.last).map((chapter) => (
                  <li key={chapter.id}>
                    <Link href={`/course/${chapter.slug}`} prefetch={false} aria-label={`فصل ${fa(chapter.id)}: ${getChapterSeo(chapter).title}`} title={getChapterSeo(chapter).title}>
                      {fa(chapter.id)}
                    </Link>
                  </li>
                ))}
              </ol>
            </div>
            <span className="atlas-station-stop" aria-hidden="true"><span /></span>
          </li>
        ))}
      </ol>
    </nav>
  );
}
