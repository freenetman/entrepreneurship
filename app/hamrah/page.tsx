import Link from 'next/link';
import type { Metadata } from 'next';
import { pageMetadata } from '@/lib/seo';
import { PwaInstallCard } from '@/components/pwa/install-card';
import { LearningDataCard } from '@/components/about/learning-data-card';
import './hamrah.css';

export const metadata: Metadata = pageMetadata({
  path: '/hamrah',
  title: 'همراه! | ابزارهای یادگیری و مشاوره‌ی کارآفرینی',
  description: 'مسیر عمومی دوره، همراه شخصی و همراه پیشرفته کارآفرینی برای دستیار هوش مصنوعی دلخواه، نصب آفلاین و مدیریت داده‌ها.',
});

export default function HamrahPage() {
  return (
    <div className="hamrah-page">
      <header className="hamrah-intro">
        <p className="hamrah-eyebrow">ابزارهای یادگیری در کنار شما</p>
        <h1>همراه!</h1>
        <p>یاد بگیرید، تمرین کنید و ایده‌تان را به عمل تبدیل کنید؛ به روشی که برای شما مناسب است.</p>
      </header>
      <nav className="hamrah-index" aria-label="بخش‌های همراه">
        <a href="#personal">انتخاب همراه</a>
        <a href="#offline">نصب و استفاده‌ی آفلاین</a>
        <a href="#data-management">مدیریت داده‌ها</a>
        <a href="#online">همراه آنلاین</a>
      </nav>

      <section id="personal" className="hamrah-section" aria-labelledby="hamrah-personal-title">
        <div className="hamrah-section-heading">
          <h2 id="hamrah-personal-title">چطور می‌خواهید پیش بروید؟</h2>
          <p>هر سه مسیر رایگان‌اند؛ دانش اصلی دوره در همه‌ی مسیرها یکسان است.</p>
        </div>
        <div className="hamrah-choice-grid">
          <article className="hamrah-choice" aria-labelledby="hamrah-general-title">
            <span className="hamrah-kicker" dir="ltr">General</span>
            <h3 id="hamrah-general-title">به سبک خودتان</h3>
            <p>درس‌ها، تمرین‌ها و مسیر یادگیری در همین سایت، آنلاین یا آفلاین؛ بدون نیاز به دستیار هوش مصنوعی.</p>
            <a href="#offline" className="hamrah-download hamrah-download-outline">نصب و استفاده‌ی آفلاین</a>
            <details className="hamrah-disclosure">
              <summary>چه امکاناتی دارم؟</summary>
              <p>۱۶ فصل، ۲۸۰ تمرین، کتاب و دفتر تمرین و امکان استفاده‌ی آفلاین.</p>
              <Link href="/library#downloads" className="hamrah-secondary-link">کتابخانه</Link>
            </details>
          </article>
          <article className="hamrah-choice hamrah-choice-personal" aria-labelledby="hamrah-custom-title">
            <span className="hamrah-kicker" dir="ltr">Personal</span>
            <h3 id="hamrah-custom-title">اگه خفنید!</h3>
            <p>همراه شخصی کارآفرینی را به ChatGPT، Claude یا دستیار دلخواهتان ببرید.</p>
            <a className="hamrah-download" href="/downloads/hamrah-personal.zip" download="hamrah-personal.zip">دریافت همراه شخصی</a>
            <span className="hamrah-file-label">ZIP | مناسب شروع با حساب رایگان</span>
            <details className="hamrah-disclosure">
              <summary>داخل بسته چیست؟</summary>
              <p>دانش کامل ۱۶ فصل و ۲۸۰ تمرین، مشاوره، ایده‌پردازی، نقد تمرین و آزمون سناریومحور؛ بدون نیاز به ابزار اختصاصی.</p>
            </details>
          </article>
          <article className="hamrah-choice hamrah-choice-advanced" aria-labelledby="hamrah-advanced-title">
            <span className="hamrah-kicker" dir="ltr">Advanced</span>
            <h3 id="hamrah-advanced-title">اگه خفنید و به اشتراک پولی هم دسترسی دارید!</h3>
            <p>تحقیق بازار، تحلیل داده و مدل مالی، تصمیم‌سازی و برنامه‌های اجرایی با دستیار خودتان.</p>
            <a className="hamrah-download" href="/downloads/hamrah-advanced.zip" download="hamrah-advanced.zip">دریافت همراه پیشرفته</a>
            <span className="hamrah-file-label">ZIP | مناسب دستیارهای مجهز به ابزارهای پیشرفته</span>
            <details className="hamrah-disclosure">
              <summary>چه چیزی بیشتر دارد؟</summary>
              <p>همه‌ی محتوای همراه شخصی، به‌علاوه‌ی جعبه‌ابزار امکان‌سنجی، مالی و نقدینگی، اعتبارسنجی مشتری، تحلیل بازار و فروش، جذب سرمایه، مدیریت ریسک و عملیات، آمادگی حقوقی و پرونده‌ی قابل انتقال کسب‌وکار. اجرای کد، پژوهش و ساخت فایل به امکانات واقعی دستیار بستگی دارد.</p>
            </details>
          </article>
        </div>

        <div className="hamrah-help">
          <details className="hamrah-disclosure">
            <summary>چطور همراه را به ChatGPT یا Claude اضافه کنم؟</summary>
            <ol>
              <li>یکی از دو بسته را دریافت کنید؛ نصب هر دو لازم نیست.</li>
              <li>اگر دستیار امکان نصب Skill دارد، ZIP را مطابق راهنمای آن اضافه کنید. در غیر این صورت فایل را باز کنید و با SKILL.md یا کپی متن آن در یک گفت‌وگوی عادی شروع کنید.</li>
              <li>مسئله‌ی خود را مطرح کنید و فقط منبع مورد نیاز را اضافه کنید. راهنمای فارسی داخل هر بسته مسیر کامل را توضیح می‌دهد.</li>
            </ol>
          </details>
          <details className="hamrah-disclosure">
            <summary>آیا اشتراک پولی یا ابزار خاص لازم است؟</summary>
            <p>هر دو بسته رایگان‌اند و اشتراک پولی شرط استفاده از آن‌ها نیست. اشتراک پولی ممکن است امکانات بیشتری برای پژوهش و تحلیل فراهم کند؛ تفاوت در ابزارهاست، نه توانمندی شما. Advanced با حساب رایگان هم قابل استفاده است و در نبود ابزار، خروجی متنی و جدول قابل کپی می‌دهد.</p>
          </details>
          <details className="hamrah-disclosure">
            <summary>حریم خصوصی و محدودیت‌ها</summary>
            <p>بسته‌ها مدل هوش مصنوعی یا سرویس آنلاین نیستند و به داده‌های ذخیره‌شده در سایت متصل نمی‌شوند. اطلاعات محرمانه را بدون بررسی حریم خصوصی دستیار وارد نکنید. تصمیم نهایی و راستی‌آزمایی واقعی بر عهده‌ی شماست.</p>
          </details>
          <Link href="/library#downloads" className="hamrah-secondary-link">همه‌ی دانلودها در کتابخانه</Link>
        </div>
      </section>

      <section id="offline" className="hamrah-section" aria-labelledby="pwa-card-title">
        <PwaInstallCard />
        <Link href="/#learning-path" className="hamrah-secondary-link">شروع یادگیری (با یا بدون نصب)</Link>
      </section>

      <div className="hamrah-section hamrah-data">
        <LearningDataCard />
      </div>

      <section id="online" className="hamrah-section" aria-labelledby="hamrah-online-title">
        <div className="hamrah-online-card">
          <div>
            <h2 id="hamrah-online-title">همراه آنلاین</h2>
            <p>مشاوره و ارزیابی در خود سایت، بدون نصب بسته؛ هنوز فعال نیست.</p>
          </div>
          <span className="hamrah-soon">به‌زودی</span>
        </div>
      </section>
    </div>
  );
}
