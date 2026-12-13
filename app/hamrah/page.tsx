import Link from 'next/link';
import type { Metadata } from 'next';
import { pageMetadata } from '@/lib/seo';
import { PwaInstallCard } from '@/components/pwa/install-card';
import { LearningDataCard } from '@/components/about/learning-data-card';
import { HamrahPrompts } from '@/components/hamrah-prompts';
import { HamrahAdvancedRequest } from '@/components/hamrah-advanced-request';
import { advancedOffer } from '@/lib/hamrah-advanced';
import './hamrah.css';

export const metadata: Metadata = pageMetadata({
  path: '/hamrah',
  title: 'همراه! | ابزارهای یادگیری و مشاوره‌ی کارآفرینی',
  description: 'همراه خودآموز، همراه شخصی و همراه پیشرفته کارآفرینی برای دستیار هوش مصنوعی دلخواه، نصب آفلاین و مدیریت داده‌ها.',
});

function PathIcon({ kind }: { kind: 'self' | 'personal' | 'advanced' }) {
  return <span className="hamrah-path-icon" aria-hidden="true">
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" focusable="false">
      {kind === 'self' ? <><path d="M12 6c-3-2.5-6-2.5-9-1v14c3-1.5 6-1.5 9 1 3-2.5 6-2.5 9-1V5c-3-1.5-6-1.5-9 1v14" /><path d="M6 9h3m6 0h3" /></>
      : kind === 'personal' ? <><path d="M20 11.5a7.5 7.5 0 0 1-7.5 7.5H4l2.6-3.1A7.5 7.5 0 1 1 20 11.5Z" /><path d="m12 7 .8 2.7L15.5 11l-2.7.8L12 14.5l-.8-2.7-2.7-.8 2.7-1.3L12 7Z" /></>
      : <><rect x="3" y="3" width="18" height="18" rx="3" /><path d="M7 16v-4m5 4V7m5 9v-6M6 17h12" /></>}
    </svg>
  </span>;
}

export default function HamrahPage() {
  return (
    <div className="hamrah-page">
      <header className="hamrah-intro">
        <p className="hamrah-eyebrow">ابزارهای یادگیری در کنار شما</p>
        <h1>همراه!</h1>
        <p>سه راه برای یادگیری و ساختن کسب‌وکار، متناسب با نیاز و شیوه‌ی کار شما.</p>
      </header>
      <nav className="hamrah-index" aria-label="بخش‌های همراه">
        <Link href="#personal">انتخاب همراه</Link>
        <Link href="#offline">نصب و استفاده‌ی آفلاین</Link>
        <Link href="#data-management">مدیریت داده‌ها</Link>
      </nav>

      <section id="personal" className="hamrah-section" aria-labelledby="hamrah-personal-title">
        <div className="hamrah-section-heading">
          <h2 id="hamrah-personal-title">چطور می‌خواهید پیش بروید؟</h2>
          <p>هر سه مسیر رایگان‌اند؛ دانش اصلی دوره در همه‌ی مسیرها یکسان است.</p>
        </div>
        <div className="hamrah-choice-grid">
          <article className="hamrah-choice hamrah-choice-self" aria-labelledby="hamrah-general-title">
            <div className="hamrah-path-heading"><PathIcon kind="self" /><span className="hamrah-kicker">همراه خودآموز</span></div>
            <h3 id="hamrah-general-title">به سبک خودتان</h3>
            <p>درس‌ها و تمرین‌ها را در همین سایت، با سرعت خودتان دنبال کنید؛ بدون نیاز به هوش مصنوعی.</p>
            <Link href="/#learning-path" className="hamrah-download">شروع یادگیری</Link>
            <Link href="#offline" className="hamrah-secondary-link">نصب و استفاده‌ی آفلاین</Link>
            <details className="hamrah-disclosure">
              <summary>چه امکاناتی دارم؟</summary>
              <p>۱۶ فصل، ۲۸۰ تمرین، کتاب و دفتر تمرین و امکان استفاده‌ی آفلاین.</p>
            </details>
          </article>
          <article className="hamrah-choice hamrah-choice-personal" aria-labelledby="hamrah-custom-title">
            <div className="hamrah-path-heading"><PathIcon kind="personal" /><span className="hamrah-kicker">همراه شخصی</span></div>
            <h3 id="hamrah-custom-title">اگر فکر می‌کنید خفنید!</h3>
            <p>اگر از هوش مصنوعی استفاده می‌کنید، همراه شخصی کارآفرینی را به ChatGPT، Claude یا دستیار دلخواهتان ببرید.</p>
            <a className="hamrah-download" href="/downloads/hamrah-personal.zip" download="hamrah-personal.zip">دریافت همراه شخصی</a>
            <span className="hamrah-file-label">ZIP | مناسب شروع با حساب رایگان</span>
            <HamrahPrompts />
            <details className="hamrah-disclosure">
              <summary>داخل بسته چیست؟</summary>
              <p>دانش کامل ۱۶ فصل و ۲۸۰ تمرین، مشاوره، ایده‌پردازی، نقد تمرین و آزمون سناریومحور؛ بدون نیاز به ابزار اختصاصی.</p>
            </details>
          </article>
          <article id="advanced-request" className="hamrah-choice hamrah-choice-advanced" aria-labelledby="hamrah-advanced-title">
            <div className="hamrah-path-heading"><PathIcon kind="advanced" /><span className="hamrah-kicker">{advancedOffer.title}</span></div>
            <h3 id="hamrah-advanced-title">{advancedOffer.headline}</h3>
            <HamrahAdvancedRequest />
          </article>
        </div>

        <section className="hamrah-help" aria-labelledby="hamrah-help-title">
          <h3 id="hamrah-help-title">سؤال‌های متداول</h3>
          <div className="hamrah-faq-list">
            <details id="hamrah-setup-help" className="hamrah-disclosure hamrah-faq-item">
              <summary>چطور همراه را به ChatGPT یا Claude اضافه کنم؟</summary>
              <div className="hamrah-faq-answer">
                <p>همراه شخصی را دریافت کنید یا برای همراه پیشرفته ایمیل بفرستید؛ نصب هر دو لازم نیست. اگر دستیار از Skill پشتیبانی می‌کند، ZIP را مطابق راهنمای آن اضافه کنید. در غیر این صورت با SKILL.md یا کپی متن آن در یک گفت‌وگوی عادی شروع کنید. راهنمای فارسی داخل بسته مسیر کامل را توضیح می‌دهد.</p>
                <Link href="/library#downloads" className="hamrah-secondary-link">دانلودهای آزاد در کتابخانه</Link>
              </div>
            </details>
            <details id="hamrah-subscription-help" className="hamrah-disclosure hamrah-faq-item">
              <summary>آیا اشتراک پولی لازم است؟</summary>
              <div className="hamrah-faq-answer">
                <p>هر دو بسته رایگان‌اند و اشتراک پولی شرط استفاده از آن‌ها نیست. تفاوت در ابزارهاست، نه توانمندی شما. همراه پیشرفته با حساب رایگان هم قابل استفاده است و در نبود ابزار، خروجی متنی و جدول قابل کپی می‌دهد.</p>
              </div>
            </details>
            <details id="hamrah-privacy" className="hamrah-disclosure hamrah-faq-item">
              <summary>اطلاعات من کجا می‌ماند؟</summary>
              <div className="hamrah-faq-answer">
                <p>بسته‌ها به داده‌های ذخیره‌شده‌ی سایت متصل نیستند. حریم خصوصی دستیار را بررسی کنید و اطلاعات محرمانه را وارد نکنید. تصمیم نهایی و راستی‌آزمایی بر عهده‌ی شماست.</p>
              </div>
            </details>
          </div>
        </section>
      </section>

      <section className="hamrah-utilities" aria-labelledby="hamrah-utilities-title">
        <h2 id="hamrah-utilities-title">ابزارهای کاربردی سایت</h2>
        <div className="hamrah-utility-grid">
          <section id="offline" className="hamrah-offline" aria-labelledby="pwa-card-title">
            <PwaInstallCard />
            <Link href="/#learning-path" className="hamrah-secondary-link">شروع یادگیری (با یا بدون نصب)</Link>
          </section>
          <div className="hamrah-data">
            <LearningDataCard />
          </div>
        </div>
      </section>
    </div>
  );
}
