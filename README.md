# دانش برای ساختن | دوره جامع کارآفرینی

وب‌سایت عمومی و رایگان دوره جامع کارآفرینی فارسی.

## وضعیت فعلی

این مخزن شامل پلتفرم یادگیری فارسی کارآفرینی با ۱۶ فصل، ۲۸۰ برگه تمرین، پروژه‌های فصلی، مرورهای تلفیقی، واژه‌نامه، منابع و مسیر یادگیری محلی است. نسخه توسعه در حال بازبینی صاحب پروژه است؛ استقرار تولید یا انتشار نهایی از طریق این مخزن انجام نمی‌شود.

## فناوری‌ها

- Next.js 16 App Router و React 19
- TypeScript
- Tailwind CSS v4
- Farsi UI: کامپوننت‌های انتخاب‌شده به روش copy/paste
- Vazirmatn Variable با میزبانی محلی از طریق Fontsource
- Docker multi-stage و Node.js 22

## اجرای محلی

```bash
npm install
npm run dev
```

سپس `http://localhost:3000` را باز کنید.

## اجرای Preview با Docker

```bash
docker compose up --build -d
```

سایت روی `http://127.0.0.1:3000` در همان سرور در دسترس است. برای دسترسی از بیرون، آن را پشت Nginx و HTTPS قرار دهید؛ پورت برنامه عمداً فقط روی localhost منتشر شده است.

مشاهده لاگ‌ها:

```bash
docker compose logs -f web
```

خاموش‌کردن:

```bash
docker compose down
```

## کنترل کیفیت

```bash
npm run typecheck
npm run build
```

## مجوزها

- کدهای اصلی پروژه: تا زمان تصویب و انتشار فایل مجوز کد، وضعیت مجوز آن جداگانه اعلام خواهد شد.
- محتوای آموزشی: سیاست موردنظر، استفاده غیرتجاری با ذکر منبع و اخذ اجازه جداگانه برای استفاده تجاری است. متن حقوقی نهایی پیش از انتشار عمومی ثبت خواهد شد.
- کامپوننت‌های اقتباس‌شده از Farsi UI تحت MIT هستند؛ جزئیات در `THIRD-PARTY-NOTICES.md` آمده است.
- فونت Vazirmatn تحت SIL Open Font License 1.1 توزیع می‌شود.

## یادداشت یادبود

متن صفحه یادبود در این شاخه پیش‌نویس است و پیش از هر انتشار عمومی باید توسط صاحب پروژه بازبینی و تأیید شود. در این نسخه هیچ نام یا تصویر شخصی استفاده نشده است.

## Learning platform checks

- `npm ci`, `npm run test:content`, `npm run typecheck`, `npm run build` validate the committed content and production build. CI runs these checks without private source documents.
- To regenerate content locally, place only the public book and workbook source DOCX files at the project root, then run `npm run extract` and `npm run build:search`. The private knowledge base is never an extraction input.
- The source has 280 numbered worksheets (226 core, 38 advanced, 16 optional). Continuation headings remain inside their worksheets. Chapter projects and integrated reviews are retained under the workbook's source guide; the library includes the book's shared glossary, bibliography, and appendices.
- Browser regressions: `npx playwright install chromium`; start the production build with `npm run start -- --port 3102`, then run `npm run test:browser`. Override `TEST_BASE_URL` and `NEXT_PUBLIC_SITE_URL` if needed. These checks cover multi-field persistence, clearing, backup restore, search, canonical URLs, and the service-worker offline fallback.
- `NEXT_PUBLIC_SITE_URL` must be set to the site's actual origin when building for hosting. No hosting or deployment is performed by these checks.

## هویت بصری وب‌سایت

نشان تأییدشدهٔ «کارآفرینی و امید» در سربرگ، فوتر، فاوآیکون، آیکون نصب و تصویر اشتراک‌گذاری پیوندها استفاده می‌شود. فایل اصلی برداری، خروجی‌های PNG و WebP، اندازه‌ها و روش بازتولید در [راهنمای دارایی‌های برند](docs/brand-assets.md) آمده‌اند.

نشانی تصویر اشتراک‌گذاری هنگام build ساخته می‌شود. Docker Compose مقدار `NEXT_PUBLIC_SITE_URL` را هم به مرحلهٔ build و هم به برنامهٔ اجراشده می‌رساند. برای ساخت تصویر با دامنهٔ سایت:

```bash
NEXT_PUBLIC_SITE_URL=https://entrepreneurship.artemisclinics.com docker compose build
```

تغییر این مقدار پس از build به‌تنهایی متادیتای صفحات ازپیش‌ساخته‌شده را تغییر نمی‌دهد؛ تصویر برنامه باید دوباره ساخته شود.

## نسخه محتوای آموزشی

نسخه تأییدشده توسط صاحب محتوا **۲.۱** است. عنوان‌های قدیمی ۲.۰ در فایل‌های منبع محلی و فایل‌های دانلود کتاب و دفتر تمرین اصلاح شده‌اند؛ عنوان نسخه در راهنمای منابع سایت نیز نمایش داده می‌شود. هسته دانشی همچنان خصوصی است و منتشر نمی‌شود.
