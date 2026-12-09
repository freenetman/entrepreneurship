import { pageMetadata, SITE_DESCRIPTION } from '@/lib/seo';
import type { Metadata } from 'next';
import Link from 'next/link';
import { DiscoveryIcon, MemorialBanner } from '@/components/site';

export const metadata: Metadata = pageMetadata({
  path: '/',
  title: 'آموزش رایگان کارآفرینی؛ دوره جامع فارسی',
  description: SITE_DESCRIPTION,
});

const learningRoutes = [
  { id: 'discover', range: '۱ تا ۴', title: 'شناخت و طراحی', description: 'مسیر خودتان، فرصت و مدل کسب‌وکار', icon: 'discover' as const, tone: 'blue' },
  { id: 'market', range: '۵ تا ۸', title: 'بازار و تصمیم‌های مسئولانه', description: 'رقابت، حقوق، اخلاق و فروش', icon: 'market' as const, tone: 'teal' },
  { id: 'resources', range: '۹ تا ۱۲', title: 'روابط، پول و نوآوری', description: 'منابعی که ایده را به عمل می‌رسانند', icon: 'resources' as const, tone: 'amber' },
  { id: 'grow', range: '۱۳ تا ۱۶', title: 'حفاظت، اداره و رشد', description: 'از دارایی‌ها تا برنامه کسب‌وکار', icon: 'grow' as const, tone: 'violet' },
];

export default function HomePage() {
  return (
    <div className="discovery-page">
      <section className="discovery-hero" aria-labelledby="home-title">
        <div className="discovery-hero-copy">
          <h1 id="home-title" className="discovery-eyebrow">آموزش رایگان کارآفرینی؛ دوره‌ی جامع فارسی</h1>
          <p className="discovery-hero-slogan">
            <span className="sr-only">از سؤال شروع کنید. به تصمیم برسید. از مشکل شروع کنید. به راه‌حل برسید.</span>
            <span className="discovery-hero-title-line" aria-hidden="true">
              از <span className="discovery-rotating-word" aria-hidden="true">
                <span className="discovery-word-first">سؤال</span>
                <span className="discovery-word-second">مشکل</span>
              </span> شروع کنید.
            </span>
            <span className="discovery-hero-title-line discovery-hero-title-accent" aria-hidden="true">
              به <span className="discovery-rotating-word" aria-hidden="true">
                <span className="discovery-word-first">تصمیم</span>
                <span className="discovery-word-second">راه‌حل</span>
              </span> برسید.
            </span>
          </p>
          <p className="discovery-intro">فرصت را بشناسید، فرض‌هایتان را بیازمایید و برای کسب‌وکارتان تصمیم بگیرید. خودآموز فارسی و کاربردی؛ با درس، مثال و تمرین.</p>
          <div className="discovery-actions">
            <Link className="discovery-button" href="/course/chapter-01">شروع از فصل اول</Link>
            <Link className="discovery-button discovery-button-secondary" href="/course">دیدن مسیر دوره</Link>
          </div>
          <p className="discovery-access-note">رایگان و بدون ثبت‌نام، با سرعت خودتان یاد بگیرید</p>
        </div>
      </section>

      <section className="discovery-route-section" aria-labelledby="route-title">
        <div className="discovery-section-heading"><div><p className="discovery-eyebrow">نقشه‌ی مسیر</p><h2 id="route-title">شانزده فصل، چهار ایستگاه</h2></div><Link href="/course" className="discovery-text-link">همه‌ی فصل‌ها</Link></div>
        <div className="discovery-route-map">
          {learningRoutes.map((route) => <Link key={route.id} href={`/course#${route.id}`} className="discovery-route" data-tone={route.tone}>
            <div className="discovery-route-top"><span className="discovery-route-icon"><DiscoveryIcon name={route.icon} /></span><span>فصل‌های {route.range}</span></div>
            <h3>{route.title}</h3><p>{route.description}</p>
          </Link>)}
        </div>
      </section>

      <section className="discovery-tools" aria-labelledby="tools-title">
        <div className="discovery-section-heading"><div><p className="discovery-eyebrow">دو مسیر برای یادگیری</p><h2 id="tools-title">مطالعه کنید، تمرین کنید</h2></div></div>
        <div className="discovery-tool-grid">
          <Link href="/course" className="discovery-tool" data-tone="blue">
            <span className="discovery-tool-icon"><DiscoveryIcon name="book" /></span>
            <span><strong>مطالعه و یادگیری</strong><span>۱۶ فصل، از شناخت مسئله تا اداره و رشد کسب‌وکار</span></span>
            <span className="discovery-tool-label">مطالعه</span>
          </Link>
          <Link href="/workbook" className="discovery-tool" data-tone="teal">
            <span className="discovery-tool-icon"><DiscoveryIcon name="practice" /></span>
            <span><strong>تمرین و به‌کارگیری</strong><span>آموخته‌ها را روی ایده و مسئله‌ی خودتان اجرا کنید</span></span>
            <span className="discovery-tool-label">تمرین</span>
          </Link>
        </div>
      </section>

      <div className="discovery-memorial"><MemorialBanner /></div>
    </div>
  );
}
