import type { Metadata } from 'next';
import Link from 'next/link';
import { absoluteUrl, pageMetadata } from '@/lib/seo';
import { CONTACT_EMAIL } from '@/lib/site-identity';
import { StructuredData } from '@/components/structured-data';
import '../about/about.css';

export const metadata: Metadata = pageMetadata({
  path: '/contact',
  title: 'تماس با ما',
  description: 'راه ارتباط با مجموعه‌ی دانشی برای ساختن برای پرسش، گزارش خطا یا درخواست اجازه‌ی استفاده‌ی تجاری.',
});

export default function ContactPage() {
  return (
    <div className="about-page">
      <StructuredData data={{
        '@context': 'https://schema.org',
        '@type': 'ContactPage',
        url: absoluteUrl('/contact'),
        mainEntity: { '@id': absoluteUrl('/#organization') },
      }} />
      <header className="about-intro-main">
        <h1>تماس با ما</h1>
      </header>
      <section className="about-contact" aria-labelledby="contact-email-title">
        <div>
          <h2 id="contact-email-title">سخنی دارید؟</h2>
          <p>برای پرسش یا گزارش خطا، نشانی صفحه و توضیح مورد را به این ایمیل بفرستید.</p>
          <p>برای استفاده‌ی تجاری از محتوا، <Link className="about-text-link" href="/terms">شرایط استفاده و بازنشر</Link> را بخوانید.</p>
        </div>
        <a href={'mailto:' + CONTACT_EMAIL} dir="ltr" className="about-contact-email">{CONTACT_EMAIL}</a>
      </section>
    </div>
  );
}
