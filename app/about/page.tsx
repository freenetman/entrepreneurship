import { pageMetadata } from '@/lib/seo';
import type { Metadata } from 'next';
import Link from 'next/link';
import { LearningDataCard } from '@/components/about/learning-data-card';
import { PwaInstallCard } from '@/components/pwa/install-card';
import { DiscoveryIcon } from '@/components/site';

export const metadata: Metadata = pageMetadata({
  path: "/about",
  title: "درباره‌ی دوره",
  description: "آشنایی با مجموعه‌ی مستقل و رایگان کارآفرینی، روش تدوین و منابع، شیوه‌ی مطالعه و تمرین، نصب برنامه و مدیریت داده‌های یادگیری.",
});

const learningSteps = [
  {
    href: '/course',
    label: 'مسیر دوره',
    icon: 'book',
    description: 'از فصل اول شروع کنید یا فصلی را انتخاب کنید که به مسئله‌ی امروزتان مربوط است.',
  },
  {
    href: '/workbook',
    label: 'دفتر تمرین',
    icon: 'practice',
    description: 'بعد از مطالعه، یکی از تمرین‌ها را روی ایده یا کسب‌وکار خودتان انجام دهید.',
  },
  {
    href: '/my-learning',
    label: 'پیشرفت من',
    icon: 'progress',
    description: 'بخش‌های خوانده‌شده و تمرین‌های تکمیل‌شده را ببینید و یادگیری را ادامه دهید.',
  },
] as const;

export default function AboutPage() {
  return (
    <div className="mx-auto max-w-5xl space-y-8 px-4 pt-8 sm:space-y-10 sm:px-6 sm:pt-12">
      <header className="about-intro">
        <div className="about-intro-main">
          <p className="about-intro-eyebrow">دانشی برای ساختن</p>
          <h1>درباره‌ی دوره</h1>
          <p>
            «دانشی برای ساختن» مجموعه‌ای آموزشی مستقل و رایگان است؛ بدون نیاز به ثبت‌نام، قابل نصب به‌صورت اپلیکیشن وب (PWA) و قابل استفاده حتی بدون اینترنت.{' '}
            (<Link href="#app-and-data" className="about-guide-link">راهنما</Link>)
            {' '}در چهار ایستگاه و شانزده فصل، از شناخت فرصت و سنجش ایده تا برنامه‌ریزی و اداره‌ی کسب‌وکار، در مسیر کارآفرینی پیش می‌روید.
          </p>
        </div>

        <div className="about-intro-panels">
          <section className="about-intro-panel about-audience" aria-labelledby="about-audience-title">
            <h2 id="about-audience-title">برای چه کسانی؟</h2>
            <p>
              این مجموعه برای کسانی است که می‌خواهند ایده‌ای را بسنجند، کار مستقلی را آغاز کنند، کسب‌وکار کوچک یا متوسطی دارند یا در یک سازمان روی محصول یا خدمتی تازه کار می‌کنند. مخاطب آن، فرد یا تیمی است که می‌خواهد درباره‌ی آغاز، اصلاح، اداره یا رشد یک کسب‌وکار، با منطق و تعهدی متناسب تصمیم بگیرد؛ شکل کسب‌وکار می‌تواند خدماتی، تولیدی، محلی یا دیجیتال باشد. و البته، برای همه‌ی کسانی که علاقه دارند یاد بگیرند تا بسازند.
            </p>
          </section>

          <section className="about-intro-panel about-why" aria-labelledby="about-why-title">
            <h2 id="about-why-title">چرا الان؟</h2>
            <p>
              کارآفرین، باغچه‌بان است! آنان بذر امید کاشتند؛ جوانه زده است. آری، خیلی زود سپیده خواهد دمید. بوی صبحِ پیش از طلوع می‌آید؛ صدای پرندگانی که تازه بیدار شده‌اند. بخوانید و یاد بگیرید؛ با هم خواهیم ساخت، کارآفرینان فردای روشن.
            </p>
          </section>
        </div>
      </header>

      <section aria-labelledby="about-steps-title">
        <h2 id="about-steps-title" className="mb-3 text-lg font-bold text-foreground">چطور از دوره استفاده کنیم؟</h2>
        <ol className="grid rounded-xl border border-border bg-card sm:grid-cols-3">
          {learningSteps.map(({ href, label, icon, description }) => (
            <li key={href} className="min-w-0 border-b border-border last:border-b-0 sm:border-e sm:border-b-0 sm:last:border-e-0">
              <Link href={href} className="group flex h-full flex-col gap-2 rounded-lg p-4 hover:bg-secondary/40 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring sm:p-5">
                <span className="flex items-center gap-2 font-bold text-primary group-hover:underline">
                  <span className="size-5 shrink-0"><DiscoveryIcon name={icon} /></span>
                  {label}
                </span>
                <span className="text-sm leading-7 text-muted-foreground">{description}</span>
              </Link>
            </li>
          ))}
        </ol>
      </section>

      <section aria-labelledby="about-editorial-title" className="space-y-4 rounded-xl border border-border bg-card p-5 sm:p-6">
        <h2 id="about-editorial-title" className="text-lg font-bold text-foreground">این مجموعه چگونه تدوین شده است؟</h2>
        <div className="space-y-3 text-sm leading-8 text-muted-foreground">
          <p>
            کتاب‌های کارآفرینی KOSGEB، از جمله <span lang="tr" dir="ltr">KOSGEB Girişimcilik El Kitabı</span> و <span lang="tr" dir="ltr">KOSGEB İleri Girişimcilik El Kitabı</span>، در کنار اسناد راهبری و منابع دیگر، نقطه‌ی شروع مطالعه و استخراج دانش این دوره بوده‌اند. مطالب پس از بررسی، انتخاب و بازآرایی، در قالب یک اثر مستقل فارسی تنظیم شده‌اند؛ این مجموعه ترجمه یا تطبیق فصل‌به‌فصل آن کتاب‌ها نیست.
          </p>
          <p>
            متن بر مفاهیم ماندگار، زبان روشن، مثال و تمرین کاربردی تمرکز دارد تا خواننده بتواند انگیزه‌ها، امکانات و محدودیت‌های خود را بسنجد و برای گام بعدی تصمیم بگیرد. اطلاعات وابسته به کشور یا زمان، مانند قوانین و حمایت‌های مالی، برای هر تصمیم واقعی به بررسی منبع معتبر و شرایط روز نیاز دارند.
          </p>
          <p>
            این پروژه‌ی آموزشی رایگان به KOSGEB وابسته نیست، از سوی آن نهاد تأیید یا نمایندگی نمی‌شود و گواهی رسمی KOSGEB صادر نمی‌کند. نام منابع برای روشن‌بودن مسیر مطالعه و تألیف آمده است.
          </p>
          <p>
            نسخه‌ی محتوای آموزشی: <strong className="font-bold text-foreground">۲.۱</strong>. ارجاعات هر درس در متن آن آمده‌اند و <Link href="/library#references" className="about-guide-link">فهرست منابع دوره</Link> در کتابخانه در دسترس است.
          </p>
        </div>
      </section>

      <div id="app-and-data" className="grid scroll-mt-24 items-start gap-4 md:grid-cols-[minmax(0,5fr)_minmax(0,4fr)]">
        <PwaInstallCard />
        <LearningDataCard />
      </div>

      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 border-t border-border pt-4">
        <p className="font-bold text-foreground">سخنی دارید؟</p>
        <a href="mailto:salam@iran-karafarin.com" dir="ltr" className="inline-flex min-h-11 items-center rounded-sm text-sm font-medium text-primary underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring">
          salam@iran-karafarin.com
        </a>
        <p className="basis-full text-sm leading-7 text-muted-foreground">اگر خطا یا ابهامی در محتوا دیدید، نشانی صفحه و توضیح مورد را به همین ایمیل بفرستید تا امکان بررسی و اصلاح فراهم شود.</p>
      </div>
    </div>
  );
}
