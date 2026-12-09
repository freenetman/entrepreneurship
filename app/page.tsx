import { pageMetadata, SITE_DESCRIPTION } from '@/lib/seo';
import type { Metadata } from 'next';
import Link from 'next/link';
import { DiscoveryIcon, MemorialBanner } from '@/components/site';
import { LearningAtlas } from '@/components/course/learning-atlas';
import { AtlasLandscape } from '@/components/course/atlas-landscape';
import { AtlasLessonPreview } from '@/components/course/atlas-lesson-preview';
import './atlas-home.css';

export const metadata: Metadata = pageMetadata({
  path: '/',
  title: 'آموزش رایگان کارآفرینی؛ دوره جامع فارسی',
  description: SITE_DESCRIPTION,
});

function PathArrow() {
  return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false"><path d="M19 12H5m6-6-6 6 6 6" /></svg>;
}

export default function HomePage() {
  return (
    <div className="discovery-page atlas-home">
      <section className="atlas-hero" aria-labelledby="home-title">
        <div className="atlas-hero-copy">
          <h1 id="home-title" className="discovery-eyebrow">آموزش رایگان کارآفرینی؛ دوره‌ی جامع فارسی</h1>
          <p className="atlas-hero-title"><span>از سؤال شروع کنید.</span><span>به تصمیم برسید.</span></p>
          <p className="discovery-intro">فرصت را بشناسید، فرض‌هایتان را بیازمایید و برای کسب‌وکارتان تصمیم بگیرید.</p>
          <div className="discovery-actions">
            <Link className="discovery-button" href="/course/chapter-01">شروع از فصل اول<PathArrow /></Link>
            <Link className="discovery-text-link" href="/course">دیدن مسیر دوره<PathArrow /></Link>
          </div>
          <p className="atlas-access-note">رایگان و بدون ثبت‌نام <span aria-hidden="true">|</span> با سرعت خودتان</p>
        </div>
        <div className="atlas-hero-art"><AtlasLandscape /></div>
      </section>

      <section className="atlas-home-route" aria-labelledby="route-title">
        <div className="atlas-section-heading">
          <h2 id="route-title">شانزده فصل، چهار ایستگاه</h2>
          <p>از ابتدا پیش بروید یا فصلِ مرتبط با مسئله‌ی امروزتان را پیدا کنید.</p>
        </div>
        <LearningAtlas />
        <div className="atlas-route-exercise">
          <svg className="atlas-exercise-connector" viewBox="0 0 140 80" fill="none" aria-hidden="true" focusable="false"><path d="M140 0C140 34 50 42 50 80" /></svg>
          <Link className="atlas-first-step" href="/workbook/W-01-01" prefetch={false}>
            <span><span className="atlas-first-step-label">یک تمرین از فصل اول</span><strong>کارآفرینی از نظر من یعنی…</strong></span>
            <DiscoveryIcon name="practice" />
          </Link>
        </div>
      </section>

      <AtlasLessonPreview />

      <section className="atlas-learning-tools" aria-label="ابزارهای یادگیری">
        <Link href="/course" className="atlas-learning-tool">
          <DiscoveryIcon name="book" />
          <span><strong>مطالعه و یادگیری</strong><span>درس‌ها، مثال‌ها و جمع‌بندی هر فصل</span></span>
        </Link>
        <Link href="/workbook" className="atlas-learning-tool">
          <DiscoveryIcon name="practice" />
          <span><strong>تمرین و به‌کارگیری</strong><span>آموخته‌ها را روی مسئله‌ی خودتان امتحان کنید</span></span>
        </Link>
        <Link href="/my-learning" className="atlas-learning-tool">
          <DiscoveryIcon name="progress" />
          <span><strong>ادامه‌ی مسیر من</strong><span>بازگشت به مطالعه و مرور پیشرفت</span></span>
        </Link>
      </section>

      <div className="discovery-memorial"><MemorialBanner /></div>
    </div>
  );
}
