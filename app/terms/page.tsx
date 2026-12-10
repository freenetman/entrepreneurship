import type { Metadata } from 'next';
import { ContentUsage } from '@/components/content-usage';
import { pageMetadata } from '@/lib/seo';
import { PROJECT_REPOSITORY } from '@/lib/site-identity';
import '../about/about.css';

export const metadata: Metadata = pageMetadata({
  path: '/terms',
  title: 'شرایط استفاده و بازنشر',
  description: 'شرایط استفاده‌ی غیرتجاری، بازنشر و درخواست اجازه‌ی استفاده‌ی تجاری از محتوای دوره‌ی کارآفرینی.',
});

export default function TermsPage() {
  return (
    <article className="about-page">
      <header className="about-intro-main">
        <h1>شرایط استفاده و بازنشر</h1>
      </header>
      <section className="about-section">
        <ContentUsage />
        <p className="about-prose">
          مجوز کد نرم‌افزار سایت و اجزای آن در <a className="about-text-link" href={PROJECT_REPOSITORY + '#مجوزها'}>مخزن رسمی پروژه</a> توضیح داده شده است.
        </p>
      </section>
    </article>
  );
}
