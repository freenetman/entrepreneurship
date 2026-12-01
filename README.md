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
npm run test:content
npm run test:presentation
npm run typecheck
npm run build
```

## نصب وب‌اپ و استفادهٔ آفلاین

- یک پیشنهاد نصب با توضیح کوتاه آفلاین، یک بار در هر مرورگر نمایش داده می‌شود. ثبت نمایش مستقل از داده‌های پیشرفت است؛ پاک‌کردن پیشرفت یا واردکردن نسخهٔ پشتیبان باعث تکرار پیشنهاد نمی‌شود. پاک‌شدن داده‌های خود مرورگر، این ترجیح را هم پاک می‌کند.
- مسیر دائمی نصب و راهنما: **پیشرفت من ← نصب و استفادهٔ آفلاین**، کنار مدیریت داده‌ها. در مرورگرهایی که نصب مستقیم را ارائه می‌کنند، دکمهٔ نصب پنجرهٔ خود مرورگر را باز می‌کند؛ در سایر حالت‌ها راهنمای سادهٔ دستگاه در دسترس است.
- نصب تنها پس از انتخاب کاربر انجام می‌شود. بستن پیشنهاد یا ردکردن پنجرهٔ مرورگر، نصب موفق محسوب نمی‌شود. در حالت اجرای نصب‌شده و در صفحهٔ یادبود پیشنهاد خودکار نمایش داده نمی‌شود.
- ابتدا با اینترنت فصل‌ها و برگه‌های موردنیاز را باز کنید تا در حافظهٔ موقت ذخیره شوند. نصب به‌تنهایی همهٔ دوره را دانلود نمی‌کند؛ بازشدن صفحات مشاهده‌نشده یا فایل‌های دانلود در حالت آفلاین تضمین نمی‌شود. مرورگر ممکن است حافظهٔ موقت را پاک کند.
- پاسخ تمرین‌ها و پیشرفت روی همان مرورگر و دستگاه ذخیره می‌شوند و همگام‌سازی ابری ندارند. برای نگهداری یا انتقال، از خروجی JSON و واردکردن داده در همان بخش استفاده کنید.
- سرویس‌ورکر در اجرای توسعهٔ `npm run dev` خاموش است. بررسی واقعی آفلاین به build تولید و اجرای `npm run start` روی HTTPS یا localhost نیاز دارد. نمایش پنجرهٔ نصب نیز به پشتیبانی و معیارهای مرورگر بستگی دارد.

## فایل‌های دانلود و منابع پروژه

دانلودهای Word حذف شده‌اند. تا دریافت PDFهای نهایی از صاحب محتوا، کتابخانه وضعیت «نسخهٔ PDF به‌زودی در دسترس خواهد بود» و دسترسی به مطالعهٔ آنلاین را نشان می‌دهد؛ لینک دانلود خالی یا نامعتبر منتشر نمی‌شود.

PDFهای عمومیِ کتاب و دفتر تمرین پس از دریافت و تأیید، به‌ترتیب با نام‌های `public/downloads/book.pdf` و `public/downloads/workbook.pdf` اضافه و کارت‌های دانلودشان فعال می‌شوند. فایل Word صرفاً ورودی محلی استخراج محتواست؛ `npm run extract` دیگر فایل منبع را در `public` کپی نمی‌کند.

دو PDF ترکیه که قبلاً ارائه شده‌اند، بدون تغییر در [پوشهٔ محلی منابع KOSGEB](source-materials/kosgeb/README.md) نگهداری می‌شوند. این فایل‌ها تا تأیید صریح انتشار در مخزن عمومی، با `.gitignore` از Git کنار گذاشته شده‌اند؛ نبودنشان در CI یا clone تازه مانع اجرا نیست. پوشهٔ منابع خارج از دارایی‌های عمومی و زمینهٔ ساخت Docker است و هیچ پیوند، دانلود، ورودی جست‌وجو یا ارجاع تازه‌ای در وب‌سایت برای آن ساخته نشده است. فهرست منابع و ارجاعات موجود دوره تغییری نکرده‌اند. کنترل محتوا از بازگشت فایل‌های Word یا ورود PDFهای منبع به `public` جلوگیری می‌کند.

سرویس‌ورکر جدید، نسخه‌های کش‌شدهٔ قدیمی `book.docx` و `workbook.docx` را هنگام فعال‌شدن پاک می‌کند و درخواست دوبارهٔ آن‌ها را با وضعیت 410 پاسخ می‌دهد. سایر صفحات آفلاین و داده‌های یادگیری حفظ می‌شوند.

## مجوزها

- کدهای اصلی پروژه: تا زمان تصویب و انتشار فایل مجوز کد، وضعیت مجوز آن جداگانه اعلام خواهد شد.
- محتوای آموزشی: سیاست موردنظر، استفاده غیرتجاری با ذکر منبع و اخذ اجازه جداگانه برای استفاده تجاری است. متن حقوقی نهایی پیش از انتشار عمومی ثبت خواهد شد.
- کامپوننت‌های اقتباس‌شده از Farsi UI تحت MIT هستند؛ جزئیات در `THIRD-PARTY-NOTICES.md` آمده است.
- فونت Vazirmatn تحت SIL Open Font License 1.1 توزیع می‌شود.

## یادداشت یادبود

متن صفحهٔ یادبود در `app/memorial/page.tsx` نگهداری می‌شود. آخرین ویرایش صاحب پروژه بدون تغییر واژه‌ها حفظ شده است؛ پاراگراف‌های بلند جاستیفای و خط آخر آن‌ها وسط‌چین است. دو پرچم کوچک شیر و خورشید در دو سوی «به نام ایران» قرار دارند.

فایل `public/images/iran-lion-sun.svg` نسخهٔ استاندارد و بدون تغییر از [FlagOfIran](https://flagofiran.com/fa/) است ([فایل اصلی](https://flagofiran.com/files/Flag_of_Iran.svg)). منبع، دارایی را با مجوز دامنهٔ عمومی معرفی کرده است. تصویر روی خود سایت میزبانی می‌شود و به دریافت خارجی هنگام مشاهدهٔ صفحه نیاز ندارد.

## Learning platform checks

- `npm ci`, `npm run test:content`, `npm run typecheck`, `npm run build` validate the committed content and production build. CI runs these checks without private source documents.
- To regenerate content locally, place only the public book and workbook source DOCX files at the project root, then run `npm run extract` and `npm run build:search`. The private knowledge base is never an extraction input.
- The source has 280 numbered worksheets (226 core, 38 advanced, 16 optional). Continuation headings remain inside their worksheets. Chapter projects and integrated reviews are retained under the workbook's source guide; the library includes the book's shared glossary, bibliography, and appendices.
- Browser regressions: `npx playwright install chromium`; start the production build with `npm run start -- --port 3102`, then run `npm run test:browser`. Override `TEST_BASE_URL` and `NEXT_PUBLIC_SITE_URL` if needed. These checks cover multi-field persistence, clearing, backup restore, search, canonical URLs, installation lifecycle, memorial layout, retired downloads, source-file isolation, and the service-worker offline fallback.
- `NEXT_PUBLIC_SITE_URL` must be set to the site's actual origin when building for hosting. No hosting or deployment is performed by these checks.

## هویت بصری وب‌سایت

نشان تأییدشدهٔ «کارآفرینی و امید» در سربرگ، فوتر، فاوآیکون، آیکون نصب و تصویر اشتراک‌گذاری پیوندها استفاده می‌شود. فایل اصلی برداری، خروجی‌های PNG و WebP، اندازه‌ها و روش بازتولید در [راهنمای دارایی‌های برند](docs/brand-assets.md) آمده‌اند.

نشانی تصویر اشتراک‌گذاری هنگام build ساخته می‌شود. Docker Compose مقدار `NEXT_PUBLIC_SITE_URL` را هم به مرحلهٔ build و هم به برنامهٔ اجراشده می‌رساند. برای ساخت تصویر با دامنهٔ سایت:

```bash
NEXT_PUBLIC_SITE_URL=https://entrepreneurship.artemisclinics.com docker compose build
```

تغییر این مقدار پس از build به‌تنهایی متادیتای صفحات ازپیش‌ساخته‌شده را تغییر نمی‌دهد؛ تصویر برنامه باید دوباره ساخته شود.

## نسخه محتوای آموزشی

نسخه تأییدشده توسط صاحب محتوا **۲.۱** است و عنوان نسخه در راهنمای منابع سایت نمایش داده می‌شود. محتوای وب، ارجاعات فصل‌ها و فهرست منابع در این تغییر بازتولید نشده‌اند. جایگزینی دانلودها با PDF پس از دریافت فایل‌های نهایی انجام می‌شود. هسته دانشی همچنان خصوصی است و منتشر نمی‌شود.
