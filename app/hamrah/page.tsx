import Link from 'next/link';
import type { Metadata } from 'next';
import { pageMetadata } from '@/lib/seo';
import { PwaInstallCard } from '@/components/pwa/install-card';
import { LearningDataCard } from '@/components/about/learning-data-card';
import './hamrah.css';

export const metadata: Metadata = pageMetadata({
  path: '/hamrah',
  title: 'همراه | ابزارهای یادگیری و مشاوره‌ی کارآفرینی',
  description: 'نصب و آماده‌سازی آفلاین دوره، نگهداری پیشرفت و دریافت همراه شخصی برای آموزش، مشاوره، تمرین و ارزیابی با دستیار هوش مصنوعی دلخواه شما.',
});

export default function HamrahPage() {
  return (
    <div className="hamrah-page">
      <header className="hamrah-intro">
        <p className="hamrah-eyebrow">ابزارهای یادگیری در کنار شما</p>
        <h1>همراه</h1>
        <p>مجموعه را روی دستگاهتان داشته باشید، از داده‌هایتان نگهداری کنید و با دستیار هوش مصنوعیِ خودتان روی ایده و کسب‌وکارتان پیش بروید.</p>
      </header>

      <nav className="hamrah-index" aria-label="بخش‌های همراه">
        <a href="#offline">نصب و استفاده‌ی آفلاین</a>
        <a href="#data-management">مدیریت داده‌ها</a>
        <a href="#personal">همراه شخصی</a>
        <a href="#online">همراه آنلاین</a>
      </nav>

      <section id="offline" className="hamrah-section" aria-labelledby="pwa-card-title">
        <div className="hamrah-section-heading">
          <span className="hamrah-kicker">همراه آفلاین</span>
          <p>برای مطالعه و تکمیل تمرین‌ها حتی زمانی که به اینترنت دسترسی ندارید.</p>
        </div>
        <PwaInstallCard />
      </section>

      <div className="hamrah-section hamrah-data">
        <LearningDataCard />
        <p className="hamrah-fineprint">پیشرفت مطالعه و پاسخ‌های تمرین در همین مرورگر ذخیره می‌شوند؛ با دریافت نسخه‌ی پشتیبان می‌توانید آن‌ها را به دستگاه دیگر ببرید. این اطلاعات به‌طور خودکار با همراه شخصی یا سرویس هوش مصنوعی همگام نمی‌شوند.</p>
      </div>

      <section id="personal" className="hamrah-section" aria-labelledby="hamrah-personal-title">
        <div className="hamrah-section-heading">
          <span className="hamrah-kicker">فایل رایگان و قابل انتقال</span>
          <h2 id="hamrah-personal-title">همراه شخصی کارآفرینی</h2>
          <p>یک بسته‌ی قابل دانلود برای استفاده در ChatGPT، Claude یا هر دستیار سازگار با متن، فایل یا مهارت سفارشی؛ شامل دستورالعمل همراه، محتوای عمومی شانزده فصل، تمرین‌ها و قالب ثبت مسیر خودتان.</p>
        </div>
        <div className="hamrah-personal-card">
          <div className="hamrah-personal-copy">
            <h3>یادگیری، مشاوره، تمرین و ارزیابی در یک همراه</h3>
            <p>می‌توانید درباره‌ی وضعیت خودتان مشورت کنید، درس مرتبط پیدا کنید، پاسخ تمرین‌ها را نقد کنید و آزمون سناریومحور بگیرید. همراه به شما در تصمیم‌گیری کمک می‌کند؛ تأیید موفقیت کسب‌وکار یا راستی‌آزمایی میدانیِ خودکار نیست.</p>
            <p>برای تصمیم‌های پیچیده‌تر، از همین همراه حالت پیشرفته را بخواهید: پژوهش بازار، تحلیل داده و مدل مالی یا خروجی اجرایی، متناسب با ابزارهای واقعاً در دسترس. در نبود ابزار، تحلیل متنی و جدول قابل کپی همچنان قابل استفاده است؛ بسته یا اشتراک جداگانه‌ای لازم نیست.</p>
            <ol>
              <li>بسته‌ی ZIP را دریافت کنید و راهنمای فارسی داخل آن را بخوانید.</li>
              <li>اگر دستیار شما از نصب مهارت (Skill) پشتیبانی می‌کند، بسته را به همان روش اضافه کنید. در غیر این صورت ZIP را باز کنید و با فایل SKILL.md یا کپی متن آن در یک گفت‌وگوی عادی شروع کنید.</li>
              <li>مسئله‌ی خود را توضیح دهید و فقط فایل فصل یا تمرین مورد نیاز را اضافه کنید؛ می‌توانید متن بخش مرتبط را هم کپی کنید. برای ادامه‌ی جلسات، در صورت تمایل خلاصه‌ی قابل انتقال را نگه دارید.</li>
            </ol>
            <p className="hamrah-fineprint">همین بسته برای حساب‌های رایگان و پولی در نظر گرفته شده است؛ امکان نصب مهارت، بارگذاری و تعداد پیام‌ها به سرویس انتخابی شما بستگی دارد. نصب مهارت، پروژه یا اشتراک پولی شرط شروع نیست. این فایل، یک مدل هوش مصنوعی یا سرویس آنلاین نیست. برای پاسخ‌گرفتن به دستیار انتخابی خود نیاز دارید. محتوای بسته عمومی است؛ اطلاعات شخصی شما در آن قرار ندارد. داده‌ی محرمانه را بدون بررسی سیاست حریم خصوصی سرویس انتخابی وارد نکنید.</p>
          </div>
          <div className="hamrah-personal-actions">
            <span className="hamrah-file-label" dir="ltr">ZIP · Skill + Course</span>
            <a className="hamrah-download" href="/downloads/hamrah-personal.zip" download="hamrah-personal.zip">دریافت همراه شخصی</a>
            <Link href="/library#downloads" className="hamrah-secondary-link">مشاهده در کتابخانه</Link>
          </div>
        </div>
      </section>

      <section id="online" className="hamrah-section" aria-labelledby="hamrah-online-title">
        <div className="hamrah-online-card">
          <div>
            <span className="hamrah-kicker">در دست طراحی</span>
            <h2 id="hamrah-online-title">همراه آنلاین</h2>
            <p>مشاوره‌ی مسئله‌محور، راهنمای مطالعه و ارزیابی تمرین‌ها داخل سایت؛ بدون نیاز به نصب بسته‌ی شخصی.</p>
          </div>
          <span className="hamrah-soon">به‌زودی</span>
        </div>
        <p className="hamrah-fineprint">همراه آنلاین هنوز فعال نیست. اکنون می‌توانید از امکانات آفلاین سایت یا بسته‌ی قابل دانلود همراه شخصی استفاده کنید.</p>
      </section>
    </div>
  );
}
