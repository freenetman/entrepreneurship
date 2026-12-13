import Link from 'next/link';
import type { Metadata } from 'next';
import { pageMetadata } from '@/lib/seo';
import { PwaInstallCard } from '@/components/pwa/install-card';
import { LearningDataCard } from '@/components/about/learning-data-card';
import { HamrahPrompts } from '@/components/hamrah-prompts';
import './hamrah.css';

export const metadata: Metadata = pageMetadata({
  path: '/hamrah',
  title: 'همراه! | ابزارهای یادگیری و مشاوره‌ی کارآفرینی',
  description: 'همراه خودآموز، همراه شخصی و همراه پیشرفته کارآفرینی برای دستیار هوش مصنوعی دلخواه، نصب آفلاین و مدیریت داده‌ها.',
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
        <Link href="#personal">انتخاب همراه</Link>
        <Link href="#prompts">پرامپت شروع</Link>
        <Link href="#offline">نصب و استفاده‌ی آفلاین</Link>
        <Link href="#data-management">مدیریت داده‌ها</Link>
        <Link href="#online">همراه آنلاین</Link>
      </nav>

      <section id="personal" className="hamrah-section" aria-labelledby="hamrah-personal-title">
        <div className="hamrah-section-heading">
          <h2 id="hamrah-personal-title">چطور می‌خواهید پیش بروید؟</h2>
          <p>هر سه مسیر رایگان‌اند؛ دانش اصلی دوره در همه‌ی مسیرها یکسان است.</p>
        </div>
        <div className="hamrah-choice-grid">
          <article className="hamrah-choice" aria-labelledby="hamrah-general-title">
            <span className="hamrah-kicker">همراه خودآموز</span>
            <h3 id="hamrah-general-title">به سبک خودتان</h3>
            <p>درس‌ها، تمرین‌ها و مسیر یادگیری در همین سایت، آنلاین یا آفلاین؛ بدون نیاز به دستیار هوش مصنوعی.</p>
            <Link href="#offline" className="hamrah-download hamrah-download-outline">نصب و استفاده‌ی آفلاین</Link>
            <details className="hamrah-disclosure">
              <summary>چه امکاناتی دارم؟</summary>
              <p>۱۶ فصل، ۲۸۰ تمرین، کتاب و دفتر تمرین و امکان استفاده‌ی آفلاین.</p>
              <Link href="/library#downloads" className="hamrah-secondary-link">کتابخانه</Link>
            </details>
          </article>
          <article className="hamrah-choice hamrah-choice-personal" aria-labelledby="hamrah-custom-title">
            <span className="hamrah-kicker">همراه شخصی</span>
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
            <span className="hamrah-kicker">همراه پیشرفته</span>
            <h3 id="hamrah-advanced-title">اگه خفنید و به اشتراک پولی هم دسترسی دارید!</h3>
            <p>تحقیق بازار، تحلیل داده و مدل مالی، تصمیم‌سازی و برنامه‌های اجرایی با دستیار خودتان.</p>
            <a className="hamrah-download" href="/downloads/hamrah-advanced.zip" download="hamrah-advanced.zip">دریافت همراه پیشرفته</a>
            <span className="hamrah-file-label">ZIP | مناسب دستیارهای مجهز به ابزارهای پیشرفته</span>
            <details className="hamrah-disclosure">
              <summary>چه چیزی بیشتر دارد؟</summary>
              <p>همه‌ی محتوای همراه شخصی، به‌علاوه‌ی آزمایشگاه مالی ۲۴ ماهه، پژوهش بازار و رقبا، مسیرهای تخصصی کسب‌وکار، تولید مستندات اجرایی، اتاق فکر و پرونده‌ی قابل انتقال. اجرای کد، پژوهش و ساخت فایل به امکانات واقعی دستیار بستگی دارد.</p>
              <a href="/downloads/hamrah-resources/advanced/templates/financial-model.xlsx" download className="hamrah-secondary-link">دریافت مستقیم مدل مالی اکسل</a>
            </details>
          </article>
        </div>

        <HamrahPrompts />

        <details className="hamrah-disclosure hamrah-help">
          <summary>راهنمای همراه شخصی و پیشرفته</summary>
          <div className="hamrah-help-content">
            <section aria-labelledby="hamrah-setup-help-title">
              <h3 id="hamrah-setup-help-title">چطور همراه را به ChatGPT یا Claude اضافه کنم؟</h3>
              <ol>
                <li>یکی از دو بسته را دریافت کنید؛ نصب هر دو لازم نیست.</li>
                <li>اگر دستیار امکان نصب Skill دارد، ZIP را مطابق راهنمای آن اضافه کنید. در غیر این صورت فایل را باز کنید و با SKILL.md یا کپی متن آن در یک گفت‌وگوی عادی شروع کنید.</li>
                <li>مسئله‌ی خود را مطرح کنید و فقط منبع مورد نیاز را اضافه کنید. راهنمای فارسی داخل هر بسته مسیر کامل را توضیح می‌دهد.</li>
              </ol>
            </section>
            <section id="hamrah-subscription-help" aria-labelledby="hamrah-subscription-title">
              <h3 id="hamrah-subscription-title">آیا اشتراک پولی یا ابزار خاص لازم است؟</h3>
              <p>هر دو بسته رایگان‌اند و اشتراک پولی شرط استفاده از آن‌ها نیست. اشتراک پولی ممکن است امکانات بیشتری برای پژوهش و تحلیل فراهم کند؛ تفاوت در ابزارهاست، نه توانمندی شما. همراه پیشرفته با حساب رایگان هم قابل استفاده است و در نبود ابزار، خروجی متنی و جدول قابل کپی می‌دهد.</p>
            </section>
            <section aria-labelledby="hamrah-privacy-title">
              <h3 id="hamrah-privacy-title">حریم خصوصی و محدودیت‌ها</h3>
              <p>بسته‌ها مدل هوش مصنوعی یا سرویس آنلاین نیستند و به داده‌های ذخیره‌شده در سایت متصل نمی‌شوند. اطلاعات محرمانه را بدون بررسی حریم خصوصی دستیار وارد نکنید. تصمیم نهایی و راستی‌آزمایی واقعی بر عهده‌ی شماست.</p>
            </section>
            <Link href="/library#downloads" className="hamrah-secondary-link">همه‌ی دانلودها در کتابخانه</Link>
          </div>
        </details>
      </section>

      <div className="hamrah-utility-grid">
        <section id="offline" className="hamrah-offline" aria-labelledby="pwa-card-title">
          <PwaInstallCard />
          <Link href="/#learning-path" className="hamrah-secondary-link">شروع یادگیری (با یا بدون نصب)</Link>
        </section>
        <div className="hamrah-data">
          <LearningDataCard />
        </div>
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
