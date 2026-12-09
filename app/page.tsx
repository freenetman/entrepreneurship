import { pageMetadata, SITE_DESCRIPTION } from '@/lib/seo';
import type { Metadata } from 'next';
import Link from 'next/link';
import { DiscoveryIcon, MemorialBanner } from '@/components/site';
import { AtlasLandscape, LearningAtlas } from '@/components/course/learning-atlas';
import './atlas-home.css';

export const metadata: Metadata = pageMetadata({
  path: '/',
  title: 'آموزش رایگان کارآفرینی؛ دوره جامع فارسی',
  description: SITE_DESCRIPTION,
});

export default function HomePage() {
  return (
    <div className="discovery-page atlas-home">
      <section className="atlas-hero" aria-labelledby="home-title">
        <div className="atlas-hero-copy">
          <h1 id="home-title" className="discovery-eyebrow">آموزش رایگان کارآفرینی؛ دوره‌ی جامع فارسی</h1>
          <p className="atlas-hero-title"><span>از سؤال شروع کنید.</span><span>به تصمیم برسید.</span></p>
          <p className="discovery-intro">فرصت را بشناسید، فرض‌هایتان را بیازمایید و برای کسب‌وکارتان تصمیم بگیرید. خودآموز فارسی و کاربردی؛ با درس، مثال و تمرین.</p>
          <div className="discovery-actions">
            <Link className="discovery-button" href="/course/chapter-01">شروع از فصل اول</Link>
            <Link className="discovery-text-link" href="/course">دیدن مسیر دوره</Link>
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
      </section>

      <section className="atlas-first-step" aria-labelledby="first-step-title">
        <div className="atlas-first-step-intro">
          <p className="discovery-eyebrow">یک تمرین از فصل اول</p>
          <h2 id="first-step-title">پیش از شروع، تعریف خودتان را بنویسید.</h2>
          <p>بعد از مطالعه، به همین تعریف برگردید. چه چیزی در نگاهتان تغییر کرده است؟</p>
        </div>
        <div className="atlas-exercise-preview">
          <p>کارآفرینی از نظر من یعنی…</p>
          <span className="atlas-writing-line" aria-hidden="true" />
          <Link className="discovery-text-link" href="/workbook/W-01-01" prefetch={false}>باز کردن تمرین «تعریف اولیه و نهایی»</Link>
        </div>
      </section>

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
