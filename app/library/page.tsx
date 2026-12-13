import { absoluteUrl, pageMetadata } from '@/lib/seo';
import { StructuredData } from '@/components/structured-data';
import type { Metadata } from 'next';
import Link from 'next/link';
import { getGlossary, getReferences, getBookGuide, getManifest } from '@/lib/content';
import { SourceGuide } from '@/components/course/source-guide';
import { SourcesList } from '@/components/course/reference-text';
import { LibraryPageClient } from './page-client';
import { DownloadCard } from '@/components/library/download-card';
import { GlossarySection } from '@/components/library/glossary-section';
import { PageTitle } from '@/components/page-title';
import { advancedOffer, advancedRequestPath } from '@/lib/hamrah-advanced';
import './library.css';

export const metadata: Metadata = pageMetadata({
  path: '/library',
  title: 'کتابخانه: کتاب، دفتر تمرین و همراه شخصی کارآفرینی',
  description: 'دانلود رایگان کتاب و دفتر تمرین نسخه‌ی ۲.۱ و بسته‌ی همراه شخصی کارآفرینی؛ واژه‌نامه، منابع و راهنمای مطالعه‌ی دوره.',
});

export default function LibraryPage() {
  const version = getManifest().contentVersion.replace(/[0-9]/g, digit => '۰۱۲۳۴۵۶۷۸۹'[Number(digit)]);
  const glossary = getGlossary();
  const references = getReferences();
  const bookGuide = getBookGuide();

  return (
    <div className="library-page">
      <StructuredData data={{
        '@context': 'https://schema.org',
        '@type': 'CollectionPage',
        '@id': absoluteUrl('/library#library'),
        url: absoluteUrl('/library'),
        name: 'کتابخانه‌ی دوره‌ی کارآفرینی',
        inLanguage: 'fa',
        isPartOf: { '@id': absoluteUrl('/#website') },
        hasPart: [
          { '@type': 'Book', name: 'کتاب جامع کارآفرینی', inLanguage: 'fa', bookEdition: getManifest().contentVersion, numberOfPages: 254, isAccessibleForFree: true, url: absoluteUrl('/downloads/book.pdf'), encoding: { '@type': 'MediaObject', contentUrl: absoluteUrl('/downloads/book.pdf'), encodingFormat: 'application/pdf' } },
          { '@type': 'Book', name: 'دفتر تمرین جامع کارآفرینی', inLanguage: 'fa', bookEdition: getManifest().contentVersion, numberOfPages: 226, isAccessibleForFree: true, url: absoluteUrl('/downloads/workbook.pdf'), encoding: { '@type': 'MediaObject', contentUrl: absoluteUrl('/downloads/workbook.pdf'), encodingFormat: 'application/pdf' } },
        ],
      }} />
      <header className="library-heading">
        <p className="library-eyebrow">همراه مطالعه و اجرا</p>
        <PageTitle icon="book">کتابخانه‌ی دوره</PageTitle>
        <p className="library-description">معنای واژه‌ها را پیدا کنید، راهنما و منابع را بخوانید یا کتاب، دفتر تمرین و همراه شخصی را دریافت کنید.</p>
      </header>
      <LibraryPageClient
        glossary={<GlossarySection terms={glossary} />}
        guides={<>
          <div className="library-panel-heading"><div><h2>راهنما و پیوست‌های کتاب</h2><p>روش استفاده، پرونده‌ی پیوسته، نقشه‌ها و نمودارهای آموزشی را اینجا پیدا کنید.</p></div></div>
          <SourceGuide sections={bookGuide} headingLevel={3} />
        </>}
        references={<>
          <div className="library-panel-heading"><div><h2>منابع و مطالعه‌ی بیشتر</h2><p>پشتوانه‌ی مطالب دوره؛ برای پیگیری و مطالعه‌ی بیشتر درباره‌ی هر موضوع.</p></div><span className="library-count">{references.length.toLocaleString('fa-IR')} منبع</span></div>
          <SourcesList references={references} />
        </>}
        downloads={<>
          <div className="library-panel-heading"><div><h2>دانلودهای دوره</h2><p>کتاب، دفتر تمرین و همراه شخصی برای مطالعه و پیش‌بردن کار با دستیار هوش مصنوعی خودتان.</p></div><span className="library-count">نسخه‌ی {version}</span></div>
          <div className="library-download-grid">
            <DownloadCard title="کتاب جامع کارآفرینی" description="خودآموز ۱۶ فصل، همراه با مثال، پروژه و پاسخ‌های تشریحی | ۲۵۴ صفحه" filename="book.pdf" fileType="PDF" href="/downloads/book.pdf" />
            <DownloadCard title="دفتر تمرین جامع کارآفرینی" description="۲۸۰ تمرین و پروژه‌های عملی ۱۶ فصل | ۲۲۶ صفحه" filename="workbook.pdf" fileType="PDF" href="/downloads/workbook.pdf" />
            <DownloadCard title="همراه شخصی کارآفرینی" description="دانش کامل دوره و مشاوره با دستیار دلخواه؛ مناسب شروع با حساب رایگان" filename="hamrah-personal.zip" fileType="ZIP" href="/downloads/hamrah-personal.zip" />
            <DownloadCard title="همراه پیشرفته کارآفرینی" description={advancedOffer.intro + ' دریافت رایگان با درخواست ایمیلی.'} fileType="ZIP" href={advancedRequestPath} actionLabel="درخواست رایگان" />
          </div>
          <p className="library-download-note">حجم کتاب ۵٫۶ و دفتر تمرین ۵٫۱ مگابایت است. همراه شخصی مستقیم و همراه پیشرفته با درخواست ایمیلی دریافت می‌شوند. هیچ‌یک از این فایل‌های دانلودی به شکل خودکار در بسته‌ی آفلاین سایت قرار نمی‌گیرند.</p>
          <p className="library-download-note">استفاده و بازنشر غیرتجاری این محتوا آزاد و رایگان است؛ حقوق استفاده‌ی تجاری برای مؤلف محفوظ است. <Link href="/about#about-usage" className="text-primary underline underline-offset-4">شرایط استفاده و بازنشر</Link></p>
          <p className="library-download-note">برای نصب و آماده‌سازی آفلاین سایت یا مدیریت پیشرفت و پاسخ‌ها، به <Link href="/hamrah" className="text-primary underline underline-offset-4">بخش همراه</Link> بروید.</p>
        </>}
      />
    </div>
  );
}
