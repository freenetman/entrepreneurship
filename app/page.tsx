import { absoluteUrl, pageMetadata, SITE_DESCRIPTION } from '@/lib/seo';
import type { Metadata } from 'next';
import Link from 'next/link';
import { MemorialBanner } from '@/components/site';
import { LearningAtlas } from '@/components/course/learning-atlas';
import { AtlasLandscape } from '@/components/course/atlas-landscape';
import { StructuredData } from '@/components/structured-data';
import { getAllChapterMetas } from '@/lib/content';
import { getChapterSeo } from '@/lib/seo-copy';
import { WebMcp } from '@/components/webmcp';
import { getSiteOrigin } from '@/lib/site-origin';
import './atlas-home.css';

export const metadata: Metadata = pageMetadata({
  path: '/',
  title: 'آموزش رایگان کارآفرینی؛ دوره‌ی جامع',
  description: SITE_DESCRIPTION,
});

function PathArrow() {
  return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false"><path d="M19 12H5m6-6-6 6 6 6" /></svg>;
}

export default function HomePage() {
  const chapters = getAllChapterMetas();
  return (
    <div className="discovery-page atlas-home">
      <WebMcp origin={getSiteOrigin()} />
      <StructuredData data={{
        '@context': 'https://schema.org',
        '@type': 'CollectionPage',
        '@id': absoluteUrl('/#course'),
        url: absoluteUrl('/'),
        name: 'دوره‌ی جامع کارآفرینی',
        inLanguage: 'fa',
        isAccessibleForFree: true,
        isPartOf: { '@id': absoluteUrl('/#website') },
        mainEntity: { '@id': absoluteUrl('/#curriculum') },
      }} />
      <StructuredData data={{
        '@context': 'https://schema.org',
        '@type': 'Course',
        '@id': absoluteUrl('/#curriculum'),
        url: absoluteUrl('/#learning-path'),
        name: 'دوره‌ی جامع کارآفرینی',
        description: SITE_DESCRIPTION,
        inLanguage: 'fa',
        isAccessibleForFree: true,
        license: absoluteUrl('/terms'),
        provider: { '@id': absoluteUrl('/#organization') },
        hasPart: chapters.map(chapter => ({
          '@type': 'LearningResource',
          name: getChapterSeo(chapter).title,
          url: absoluteUrl('/course/' + chapter.slug),
          learningResourceType: 'Lesson',
        })),
      }} />
      <section className="atlas-hero" aria-labelledby="home-title">
        <div className="atlas-hero-copy">
          <p className="discovery-eyebrow">دوره‌ی جامع و رایگان</p>
          <h1 id="home-title" className="atlas-hero-title"><span>کارآفرینی را</span><span>قدم‌به‌قدم یاد بگیرید.</span></h1>
          <p className="discovery-intro">برای شناخت فرصت، آزمودن ایده و تصمیم‌گیری درباره‌ی کسب‌وکارتان؛ همراه با مثال و تمرین. بدون نیاز به ثبت‌نام.</p>
        </div>
        <div className="atlas-hero-aside">
          <div className="atlas-hero-art"><AtlasLandscape /></div>
          <div className="atlas-hero-start">
            <div className="discovery-actions">
              <Link className="discovery-button" href="/course/chapter-01">شروع فصل ۱<PathArrow /></Link>
              <Link className="discovery-button discovery-button-secondary" href="/hamrah">یادگیری با همراه!</Link>
            </div>
          </div>
        </div>
      </section>

      <section id="learning-path" className="atlas-home-route" aria-labelledby="route-title">
        <div className="atlas-section-heading">
          <h2 id="route-title">مسیر یادگیری با ۴ گام در ۱۶ فصل!</h2>
        </div>
        <LearningAtlas />
        <div className="atlas-route-action">
          <Link className="discovery-button discovery-button-secondary" href="/about">درباره این مجموعه</Link>
          <Link className="discovery-button discovery-button-secondary" href="/workbook">دفتر تمرین<PathArrow /></Link>
        </div>
      </section>

      <div className="discovery-memorial"><MemorialBanner /></div>
    </div>
  );
}
