import Link from "next/link";

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-40 border-b border-border/80 bg-background/95 backdrop-blur-sm">
      <div className="mx-auto flex min-h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
        <Link href="/" className="flex items-center gap-3 rounded-md focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring">
          <span aria-hidden="true" className="grid size-9 place-items-center rounded-xl bg-primary text-primary-foreground">
            <svg viewBox="0 0 24 24" fill="none" className="size-5" aria-hidden="true">
              <path d="M12 20c-4.5-2.3-6.8-5.5-6.8-9.2 0-2.2 1.5-4.1 3.6-4.1 1.5 0 2.6.8 3.2 2.1.7-1.3 1.8-2.1 3.3-2.1 2.1 0 3.5 1.9 3.5 4.1 0 3.7-2.3 6.9-6.8 9.2Z" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
              <path d="M12 18.5c-.1-4.2.8-7.2 3.1-9.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
            </svg>
          </span>
          <span className="flex flex-col leading-tight">
            <span className="text-sm font-bold sm:text-base">دانش برای ساختن</span>
            <span className="mt-1 text-[10px] text-muted-foreground sm:text-xs">دوره جامع کارآفرینی</span>
          </span>
        </Link>
        <nav aria-label="ناوبری اصلی" className="flex items-center gap-3 text-sm sm:gap-6">
          <Link href="/#course" className="hidden text-muted-foreground transition-colors hover:text-foreground sm:inline">مسیر یادگیری</Link>
          <Link href="/memorial/" className="text-muted-foreground transition-colors hover:text-foreground">یادبود</Link>
          <Link href="/#about" className="hidden text-muted-foreground transition-colors hover:text-foreground sm:inline">درباره</Link>
        </nav>
      </div>
    </header>
  );
}

export function SiteFooter() {
  return (
    <footer className="mt-20 border-t border-border bg-[#f1efe9]">
      <div className="mx-auto flex max-w-6xl flex-col gap-4 px-4 py-8 text-sm text-muted-foreground sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <p>دانش باید در دسترس همگان باشد.</p>
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
          <Link href="/memorial/" className="hover:text-foreground">یادبود</Link>
          <a href="https://github.com/freenetman/entrepreneurship" className="hover:text-foreground" rel="noreferrer">مخزن پروژه</a>
          <span dir="ltr" className="text-xs">Free learning · Open access</span>
        </div>
      </div>
    </footer>
  );
}

export function MemorialBanner() {
  return (
    <section aria-labelledby="memorial-banner-title" className="overflow-hidden rounded-2xl bg-[#24292b] text-[#f6f3ec]">
      <div className="flex flex-col gap-4 px-5 py-5 sm:flex-row sm:items-center sm:justify-between sm:px-7">
        <div className="flex items-start gap-4">
          <span aria-hidden="true" className="mt-1 grid size-9 shrink-0 place-items-center rounded-full border border-white/20 text-[#d8cbb5]">
            <svg viewBox="0 0 24 24" fill="none" className="size-4" aria-hidden="true"><path d="M12 20s-6.5-3.8-6.5-9.2A3.8 3.8 0 0 1 12 8.5a3.8 3.8 0 0 1 6.5 2.3C18.5 16.2 12 20 12 20Z" stroke="currentColor" strokeWidth="1.4" /></svg>
          </span>
          <div className="max-w-2xl">
            <p className="text-xs text-[#d8cbb5]">به یاد جاویدنامان</p>
            <h2 id="memorial-banner-title" className="mt-1 text-lg font-semibold leading-8 sm:text-xl">یادشان را با ساختن آینده‌ای انسانی زنده نگه می‌داریم.</h2>
            <p className="mt-1 text-sm leading-7 text-white/70">این مجموعه آموزشی، ادای احترامی کوچک به جوانانی است که در دی‌ماه جان خود را از دست دادند.</p>
          </div>
        </div>
        <Link href="/memorial/" className="inline-flex min-h-10 shrink-0 items-center gap-2 self-start rounded-lg border border-white/25 px-4 py-2 text-sm text-white transition-colors hover:bg-white/10 sm:self-center">یادداشت یادبود <span aria-hidden="true">←</span></Link>
      </div>
    </section>
  );
}
