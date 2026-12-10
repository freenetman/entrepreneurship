import { pageMetadata } from '@/lib/seo';
import type { Metadata } from 'next';
import Link from 'next/link';
import { LearningDataCard } from '@/components/about/learning-data-card';
import { PwaInstallCard } from '@/components/pwa/install-card';
import { DiscoveryIcon, MemorialBanner } from '@/components/site';
import './about.css';

export const metadata: Metadata = pageMetadata({
  path: "/about",
  title: "درباره‌ی دوره",
  description: "آشنایی با مجموعه‌ی مستقل و رایگان کارآفرینی، روش تدوین و منابع، شرایط استفاده و بازنشر، شیوه‌ی مطالعه و تمرین، نصب برنامه و مدیریت داده‌های یادگیری.",
});

const learningSteps = [
  {
    href: '/#learning-path',
    number: '۱',
    action: 'بخوانید',
    label: 'فصل‌های دوره',
    icon: 'book',
    description: 'از فصل اول شروع کنید یا فصلی را انتخاب کنید که به مسئله‌ی امروزتان مربوط است.',
  },
  {
    href: '/workbook',
    number: '۲',
    action: 'به کار ببندید',
    label: 'دفتر تمرین',
    icon: 'practice',
    description: 'بعد از مطالعه، یکی از تمرین‌ها را روی ایده یا کسب‌وکار خودتان انجام دهید.',
  },
  {
    href: '/my-learning',
    number: '۳',
    action: 'ادامه دهید',
    label: 'مسیر من',
    icon: 'progress',
    description: 'بخش‌های خوانده‌شده و تمرین‌های تکمیل‌شده را ببینید و یادگیری را ادامه دهید.',
  },
] as const;

export default function AboutPage() {
  return (
    <div className="about-page">
      <header className="about-hero">
        <div className="about-intro-main">
          <p className="about-eyebrow">دانشی برای ساختن</p>
          <h1>درباره‌ی دوره</h1>
          <p className="about-lead">«دانشی برای ساختن» مجموعه‌ای آموزشی مستقل و رایگان است.</p>
          <p className="about-intro-description">
            در چهار ایستگاه و شانزده فصل، از شناخت فرصت و سنجش ایده تا برنامه‌ریزی و اداره‌ی کسب‌وکار، در مسیر کارآفرینی پیش می‌روید.
          </p>
          <ul className="about-access" aria-label="شیوه‌ی دسترسی به دوره">
            <li>بدون نیاز به ثبت‌نام</li>
            <li>قابل استفاده‌ی آفلاین</li>
          </ul>
        </div>

        <section className="about-why" aria-labelledby="about-why-title">
          <div className="about-why-heading">
            <h2 id="about-why-title">چرا الان؟</h2>
            <DiscoveryIcon name="grow" />
          </div>
          <p className="about-why-lead">کارآفرین، باغچه‌بان است!</p>
          <p>
            آنان بذر امید کاشتند؛ جوانه زده است. آری، خیلی زود سپیده خواهد دمید. بوی صبحِ پیش از طلوع می‌آید؛ صدای پرندگانی که تازه بیدار شده‌اند. بخوانید و یاد بگیرید؛ با هم خواهیم ساخت، کارآفرینان فردای روشن.
          </p>
        </section>
      </header>

      <nav className="about-index" aria-label="در این صفحه">
        <a href="#about-audience">برای چه کسانی؟</a>
        <a href="#about-steps">روش استفاده</a>
        <a href="#about-editorial">تدوین و منابع</a>
        <a href="#about-usage">استفاده و بازنشر</a>
        <a href="#app-and-data" className="about-guide-link">نصب و مدیریت داده‌ها</a>
      </nav>

      <section id="about-audience" className="about-section about-split" aria-labelledby="about-audience-title">
        <div className="about-section-heading">
          <h2 id="about-audience-title">برای چه کسانی؟</h2>
          <p>برای همه‌ی کسانی که علاقه دارند<br /> یاد بگیرند تا بسازند.</p>
        </div>
        <div className="about-prose">
          <p>
            این مجموعه برای کسانی است که می‌خواهند <strong>ایده‌ای را بسنجند</strong>، <strong>کار مستقلی را آغاز کنند</strong>، کسب‌وکار کوچک یا متوسطی دارند یا در یک سازمان روی محصول یا خدمتی تازه کار می‌کنند.
          </p>
          <p>
            مخاطب آن، فرد یا تیمی است که می‌خواهد درباره‌ی آغاز، اصلاح، اداره یا رشد یک کسب‌وکار، با منطق و تعهدی متناسب تصمیم بگیرد؛ شکل کسب‌وکار می‌تواند خدماتی، تولیدی، محلی یا دیجیتال باشد.
          </p>
        </div>
      </section>

      <section id="about-steps" className="about-section about-learning" aria-labelledby="about-steps-title">
        <div className="about-section-heading">
          <h2 id="about-steps-title">چطور از دوره استفاده کنیم؟</h2>
          <p>از مطالعه تا تصمیم، با تمرین روی مسئله‌ی خودتان.</p>
        </div>
        <ol className="about-steps">
          {learningSteps.map(({ href, number, action, label, icon, description }) => (
            <li key={href}>
              <Link href={href} className="about-step-link">
                <span className="about-step-number" aria-hidden="true">{number}</span>
                <span className="about-step-copy">
                  <strong className="about-step-action">{action}</strong>
                  <span className="about-step-description">{description}</span>
                  <span className="about-step-destination">
                    <DiscoveryIcon name={icon} />
                    {label}
                    <span aria-hidden="true">←</span>
                  </span>
                </span>
              </Link>
            </li>
          ))}
        </ol>
      </section>

      <div className="discovery-memorial"><MemorialBanner /></div>

      <section id="about-editorial" className="about-section about-split" aria-labelledby="about-editorial-title">
        <div className="about-section-heading">
          <h2 id="about-editorial-title">این مجموعه چگونه تدوین شده است؟</h2>
          <p>از مطالعه‌ی منابع تا یک اثر مستقل.</p>
        </div>
        <div className="about-prose about-editorial-copy">
          <p>
            کتاب‌های کارآفرینی KOSGEB، از جمله <span lang="tr" dir="ltr">KOSGEB Girişimcilik El Kitabı</span> و <span lang="tr" dir="ltr">KOSGEB İleri Girişimcilik El Kitabı</span>، در کنار اسناد راهبری و منابع دیگر، نقطه‌ی شروع مطالعه و استخراج دانش این دوره بوده‌اند. مطالب پس از بررسی، انتخاب و بازآرایی، در قالب یک اثر مستقل تنظیم شده‌اند؛ این مجموعه ترجمه یا تطبیق فصل‌به‌فصل آن کتاب‌ها نیست.
          </p>
          <p>
            متن بر مفاهیم ماندگار، زبان روشن، مثال و تمرین کاربردی تمرکز دارد تا خواننده بتواند انگیزه‌ها، امکانات و محدودیت‌های خود را بسنجد و برای گام بعدی تصمیم بگیرد. اطلاعات وابسته به کشور یا زمان، مانند قوانین و حمایت‌های مالی، برای هر تصمیم واقعی به بررسی منبع معتبر و شرایط روز نیاز دارند.
          </p>
          <p className="about-source-note">
            این پروژه‌ی آموزشی رایگان به KOSGEB وابسته نیست، از سوی آن نهاد تأیید یا نمایندگی نمی‌شود و گواهی رسمی KOSGEB صادر نمی‌کند. نام منابع برای روشن‌بودن مسیر مطالعه و تألیف آمده است.
          </p>
          <p>
            نسخه‌ی محتوای آموزشی: <strong>۲.۱</strong>. ارجاعات هر درس در متن آن آمده‌اند و <Link href="/library#references" className="about-text-link">فهرست منابع دوره</Link> در کتابخانه در دسترس است.
          </p>
        </div>
      </section>

      <section id="about-usage" className="about-section about-split" aria-labelledby="about-usage-title">
        <div className="about-section-heading">
          <h2 id="about-usage-title">استفاده و بازنشر محتوا</h2>
          <p>برای یادگیری و به‌اشتراک‌گذاشتن دانش.</p>
        </div>
        <div className="about-prose">
          <p>
            هرگونه استفاده‌ی غیرتجاری از محتوای تألیفی این دوره، شامل کتاب، دفتر تمرین و محتوای آموزشی سایت، <strong>آزاد و رایگان است</strong>. این اجازه، تکثیر و بازنشر، آموزش، ترجمه، اقتباس و ویرایش غیرتجاری را نیز در بر می‌گیرد و به دریافت اجازه‌ی جداگانه نیاز ندارد.
          </p>
          <p>
            <strong>حقوق استفاده‌ی تجاری برای مؤلف محفوظ است.</strong> استفاده‌ی تجاری نیازمند اجازه‌ی مؤلف است؛ برای هماهنگی به <a href="mailto:salam@iran-karafarin.com" className="about-text-link" dir="ltr">salam@iran-karafarin.com</a> ایمیل بزنید.
          </p>
          <p className="about-source-note">
            این شرایط درباره‌ی محتوای تألیفی دوره است. منابع، تصاویر، فونت‌ها و دیگر آثار متعلق به اشخاص ثالث، تابع شرایط صاحبان حقوق خود هستند.
          </p>
        </div>
      </section>

      <section id="app-and-data" className="about-section about-app" aria-labelledby="about-app-title">
        <div className="about-section-heading">
          <h2 id="about-app-title">دوره را همراه داشته باشید</h2>
          <p>قابل نصب به‌صورت اپلیکیشن وب (PWA) و قابل استفاده حتی بدون اینترنت.</p>
        </div>
        <div className="about-utilities">
          <PwaInstallCard />
          <LearningDataCard />
        </div>
      </section>

      <section className="about-contact" aria-labelledby="about-contact-title">
        <div>
          <h2 id="about-contact-title">سخنی دارید؟</h2>
          <p>اگر خطا یا ابهامی در محتوا دیدید، نشانی صفحه و توضیح مورد را به همین ایمیل بفرستید تا امکان بررسی و اصلاح فراهم شود.</p>
        </div>
        <a href="mailto:salam@iran-karafarin.com" dir="ltr" className="about-contact-email">
          salam@iran-karafarin.com
        </a>
      </section>
    </div>
  );
}
