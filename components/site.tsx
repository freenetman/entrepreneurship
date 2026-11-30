import Link from 'next/link';
import { ThemeToggle } from './theme-toggle';
import { SiteNavigation } from './site-navigation';
import '@/app/discovery.css';

export function DiscoveryIcon({ name }: { name: 'book' | 'practice' | 'progress' | 'discover' | 'market' | 'resources' | 'grow' }) {
  const paths = {
    book: <><path d="M12 5v15M3 4.5c3.2-.9 6.2-.4 9 1.6 2.8-2 5.8-2.5 9-1.6v14c-3.2-.9-6.2-.4-9 1.6-2.8-2-5.8-2.5-9-1.6z" /></>,
    practice: <><path d="M14 4H5v16h14v-9M10 14l2.5-.5L21 5l-2-2-8.5 8.5zM16 5l2 2" /></>,
    progress: <><path d="M5 19V12M12 19V8M19 19V4M3 20.5h18" /></>,
    discover: <><circle cx="12" cy="12" r="9" /><path d="m15.5 8.5-2 5-5 2 2-5z" /></>,
    market: <><path d="m3 9 2-5h14l2 5M4 11v9h16v-9M9 20v-7h6v7M3 9a3 3 0 0 0 6 0 3 3 0 0 0 6 0 3 3 0 0 0 6 0" /></>,
    resources: <><circle cx="7" cy="7" r="3" /><circle cx="17" cy="7" r="3" /><path d="M2 20v-3a5 5 0 0 1 10 0v3M14 12a5 5 0 0 1 8 5v3M17 14v6M15 17h4" /></>,
    grow: <><path d="M12 21V10M12 15C5 16 3 12 3 7c5-1 9 2 9 8ZM12 11c0-6 4-9 9-8 0 5-3 9-9 8Z" /></>,
  };
  return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{paths[name]}</svg>;
}

export function SiteHeader() {
  return (
    <header className="site-header">
      <div className="site-header-inner">
        <Link href="/" className="site-brand" aria-label="دانش برای ساختن، صفحه نخست">
          <span aria-hidden="true" className="site-brand-mark">
            <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <path d="M12 20c-4.5-2.3-6.8-5.5-6.8-9.2 0-2.2 1.5-4.1 3.6-4.1 1.5 0 2.6.8 3.2 2.1.7-1.3 1.8-2.1 3.3-2.1 2.1 0 3.5 1.9 3.5 4.1 0 3.7-2.3 6.9-6.8 9.2Z" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
              <path d="M12 18.5c-.1-4.2.8-7.2 3.1-9.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
            </svg>
          </span>
          <span className="site-brand-copy"><strong>دانش برای ساختن</strong><span>دوره جامع کارآفرینی</span></span>
        </Link>
        <div className="site-header-controls">
          <SiteNavigation />
          <div className="site-header-tools">
            <Link href="/search" aria-label="جستجو در دوره" className="site-icon-button" title="جستجو در دوره">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5" /><path d="m16 16 4.5 4.5" /></svg>
            </Link>
            <ThemeToggle />
          </div>
        </div>
      </div>
    </header>
  );
}

export function SiteFooter() {
  return (
    <footer className="site-footer">
      <div className="site-footer-inner">
        <div className="site-footer-note"><p>دانش برای ساختن</p><span>آموزش آزاد و رایگان؛ بدون نیاز به ثبت‌نام</span></div>
        <nav aria-label="پیوندهای پایانی" className="site-footer-links">
          <Link href="/library">کتابخانه</Link>
          <Link href="/library#glossary">واژه‌نامه</Link>
          <Link href="/memorial/">یادبود</Link>
          <a href="https://github.com/freenetman/entrepreneurship" rel="noreferrer">مخزن پروژه</a>
        </nav>
      </div>
    </footer>
  );
}

export function MemorialBanner() {
  return (
    <section aria-labelledby="memorial-banner-title" className="memorial-banner">
      <span aria-hidden="true" className="memorial-banner-symbol">
        <svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M12 20s-6.5-3.8-6.5-9.2A3.8 3.8 0 0 1 12 8.5a3.8 3.8 0 0 1 6.5 2.3C18.5 16.2 12 20 12 20Z" stroke="currentColor" strokeWidth="1.4" /></svg>
      </span>
      <div className="memorial-banner-copy">
        <h2 id="memorial-banner-title">به یاد جانفشانان راه آزادی</h2>
        <p>این مجموعه آموزشی را بهانه می‌کنم برای یادآوری ارزشهای بازتعریف شده‌ای که تکه پاره های وجودمان که در دی‌ماه خونین 1404 با جان فشانی آفریدند. کارآفرینان حقیقی که ارزشهای بنیادین را بازآفرینی کردند و دوباره در سرزمینمان دانه‌های امید کاشتند.</p>
      </div>
      <Link href="/memorial/" className="memorial-banner-link">یادداشت یادبود</Link>
    </section>
  );
}
