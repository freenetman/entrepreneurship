import type { CSSProperties } from 'react';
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
  return (
    <nav className={`learning-atlas ${className}`} aria-label="ایستگاه‌های مسیر یادگیری">
      <svg className="atlas-route-line" viewBox="0 0 1000 100" preserveAspectRatio="none" fill="none" aria-hidden="true" focusable="false">
        <path d="M1000 18C956 18 918 45 875 45S701 72 625 72 452 50 375 50 205 22 125 22 45 40 0 40" vectorEffect="non-scaling-stroke" />
      </svg>
      <ol className="atlas-stations">
        {learningStations.map((station, index) => (
          <li className="atlas-station" key={station.id} style={{ '--station-height': `${stationHeights[index]}%` } as CSSProperties}>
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

/** A small, theme-aware landscape built from the approved path and sun vocabulary. */
export function AtlasLandscape() {
  return (
    <svg className="atlas-landscape" viewBox="0 0 620 390" fill="none" aria-hidden="true" focusable="false">
      <circle className="atlas-landscape-sun" cx="286" cy="80" r="37" />
      <path className="atlas-landscape-far" d="M0 193C68 171 99 100 149 124S224 190 269 164 322 128 366 153 459 244 620 230V390H0Z" />
      <path className="atlas-landscape-mid" d="M0 207C87 206 103 170 184 184S318 248 395 214 520 230 620 284V390H0Z" />
      <path className="atlas-landscape-near" d="M0 264C117 206 201 238 297 271S466 250 620 310V390H0Z" />
      <path className="atlas-landscape-path" d="M59 390C63 336 170 294 278 274S381 251 294 226 198 193 225 172C181 191 235 220 270 236S297 247 224 254 26 298 0 344V390Z" />
      <path className="atlas-landscape-contour" d="M19 240C110 214 155 219 215 239M392 282C469 280 548 303 602 328M36 164C85 147 109 116 147 133" />
    </svg>
  );
}
