# دانشی برای ساختن | دوره جامع کارآفرینی

وب‌سایت عمومی و رایگان دوره جامع کارآفرینی فارسی.

## سخنی با شما

این دوره را با این نگاه نوشته‌ایم که کارآفرینی نه یک تیپ شخصیتی خاص است و نه صرفاً ثبت شرکت، داشتن سرمایه یا راه‌اندازی یک استارتاپ فناوری. کارآفرینی فرایندی برای دیدن یک فرصت یا مسئله، خلق ارزش، اقدام و یادگیری در شرایط عدم‌قطعیت است. هدف این مجموعه متقاعدکردن همه به راه‌اندازی کسب‌وکار نیست؛ هدف این است که هر مخاطب بتواند مسیر، انگیزه‌ها، امکانات و محدودیت‌های خود را واقع‌بینانه بسنجد و برای گام بعدی تصمیم آگاهانه بگیرد. گاهی تصمیم درست، شروع‌کردن است؛ گاهی آمادگی بیشتر، یافتن همکار، تغییر نقش یا حتی مکث‌کردن.

در تدوین این اثر، کتاب‌های ترکیِ کارآفرینی KOSGEB، از جمله **KOSGEB Girişimcilik El Kitabı** و **KOSGEB İleri Girişimcilik El Kitabı**، در کنار اسناد راهبری و منابع دیگر، به‌عنوان نقطه‌ی شروع مطالعه و استخراج دانش استفاده شده‌اند. گستره‌ای از موضوعات آن منابع ــ از مفاهیم پایه، فرصت‌یابی و امکان‌سنجی تا مدل کسب‌وکار، بازار، حقوق، اخلاق، بازاریابی، شبکه‌سازی، مالی و تأمین مالی، نوآوری، مالکیت فکری، مدیریت و رشد ــ در طراحی دامنه‌ی این دوره مورد توجه بوده است. بااین‌حال، این مجموعه ترجمه یا بازنویسی کتاب‌های KOSGEB و تطبیق فصل‌به‌فصل با آن‌ها نیست؛ مطالب پس از بررسی، انتخاب، ارزیابی و بازآرایی، در قالب یک اثر مستقل و فارسی‌زبان تنظیم شده‌اند.

مخاطب دوره فقط بنیان‌گذاران استارتاپ‌ها نیست. خوداشتغالی، کسب‌وکارهای کوچک و محلی، کارآفرینی درون‌سازمانی و کارآفرینی اجتماعی نیز در دامنه‌ی آن قرار دارند. به همین دلیل، مثال‌ها و تمرین‌ها باید به تصمیم‌ها و موقعیت‌های واقعی طیف متنوعی از مخاطبان کمک کنند؛ نه اینکه یک الگوی واحد از «کارآفرین موفق» بسازند یا وعده‌ی موفقیت قطعی بدهند.

در متن اصلی بر مفاهیم ماندگار، زبان روشن و کاربرد عملی تمرکز می‌کنیم. آمار، قوانین، حمایت‌ها و تعریف‌های اداری وابسته به یک کشور یا نهاد، جز در موارد ضروری، وارد هسته‌ی آموزشی نمی‌شوند؛ اطلاعات زمان‌حساس در صورت نیاز باید جداگانه و با ذکر دامنه و تاریخ اعتبار بررسی شوند. منابع پشتوانه‌ی تألیف‌اند، نه موضوع متن: محتوای آموزشی باید مستقل، منسجم و برای خواننده‌ای که منابع اولیه را ندیده است قابل‌فهم باشد.

این وب‌سایت یک پروژه‌ی آموزشی مستقل است؛ وابسته به KOSGEB نیست، از سوی آن نهاد تأیید یا نمایندگی نمی‌شود و گواهی رسمی KOSGEB صادر نمی‌کند. نام کتاب‌ها و نهادهای یادشده صرفاً برای توضیح زمینه‌ی مطالعه و مسیر تألیف آمده است.

## وضعیت فعلی

این مخزن شامل پلتفرم یادگیری فارسی کارآفرینی با ۱۶ فصل، ۲۸۰ برگه تمرین، پروژه‌های فصلی، مرورهای تلفیقی، واژه‌نامه، منابع و مسیر یادگیری محلی است. دامنه‌ی عمومی دوره `iran-karafarin.com` است. زیردامنه‌ی `ka.artemisclinics.com` فقط برای استقرار و آزمون برنچ `dev` به کار می‌رود. تغییرات ابتدا در یک PR به `dev` بررسی می‌شوند و سپس از مسیر انتشار `dev` به `main` می‌رسند.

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
NEXT_PUBLIC_SITE_URL=http://localhost:3000 docker compose up --build -d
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

## نصب برنامه و استفاده‌ی آفلاین

- یک پیشنهاد نصب با توضیح کوتاه آفلاین، یک بار در هر مرورگر نمایش داده می‌شود. ثبت نمایش مستقل از داده‌های پیشرفت است؛ پاک‌کردن پیشرفت یا واردکردن نسخه‌ی پشتیبان باعث تکرار پیشنهاد نمی‌شود. پاک‌شدن داده‌های خود مرورگر، این ترجیح را هم پاک می‌کند.
- مسیر دائمی نصب و راهنما **همراه ← نصب و استفاده‌ی آفلاین** است. مدیریت داده‌ها در همان صفحه در دسترس است. بسته‌ی همراه شخصی هوش مصنوعی نیز به‌صورت جداگانه از بخش همراه یا کتابخانه قابل دریافت است؛ فایل ZIP هنگام build از محتوای عمومی شانزده فصل و ۲۸۰ برگه تولید می‌شود و در بسته‌ی آفلاین سایت پیش‌بارگیری نمی‌شود. در مرورگرهای پشتیبان نصب مستقیم، دکمه‌ی نصب پنجره‌ی مرورگر را باز می‌کند. در سایر حالت‌ها از راهنمای دستگاه استفاده کنید.
- نصب تنها پس از انتخاب کاربر انجام می‌شود. بستن پیشنهاد یا ردکردن پنجره‌ی مرورگر، نصب موفق محسوب نمی‌شود. در حالت اجرای نصب‌شده و در صفحه‌ی یادبود پیشنهاد خودکار نمایش داده نمی‌شود.
- برای دسترسی به **همه‌ی بخش‌های سایت**، در همین بخش دکمه‌ی **«آماده‌سازی آفلاین»** را بزنید و تا پیام تکمیل، صفحه را باز نگه دارید. تمام ۱۶ فصل، ۲۸۰ برگه‌ی تمرین، خانه و تایملاین دوره، دفتر تمرین، کتابخانه و واژه‌نامه، جستجو، یادبود، مسیر من، درباره و همراه در نسخه‌ی آفلاین قرار می‌گیرند. لازم نیست صفحات را جداگانه باز کنید. نصب برنامه اختیاری است و به‌تنهایی این دانلود را شروع نمی‌کند.
- دریافت کامل فقط با انتخاب کاربر و حداکثر شش درخواست هم‌زمان انجام می‌شود. اندازه‌ی تقریبی دانلود فشرده و فضای محتوا از build واقعی در همان بخش نمایش داده می‌شود. بارگذاری عادی سایت هیچ‌یک از صفحات یا داده‌های اضافی این بسته را یک‌جا دانلود نمی‌کند. فایل‌های PDF کتاب و دفتر تمرین و لینک‌های بیرونی جزو بسته نیستند و خودکار پیش‌بارگیری نمی‌شوند.
- توقف، قطع اتصال یا بستن صفحه، دانلود ناقص را به نسخه‌ی کامل تبدیل نمی‌کند. «ادامه‌ی آماده‌سازی» فایل‌های معتبر موجود را دوباره استفاده می‌کند. پس از آماده‌شدن، «بررسی نسخه‌ی تازه» و در صورت نیاز «به‌روزرسانی نسخه‌ی آفلاین» در دسترس است. نسخه‌ی قبلی تا تکمیل جایگزین حفظ می‌شود. «حذف محتوای آفلاین» فقط محتوای دانلودشده را حذف می‌کند و پاسخ‌ها و پیشرفت را پاک نمی‌کند.
- بدون آماده‌سازی کامل، دسترسی آفلاین به کش محدودِ صفحات اخیراً مشاهده‌شده وابسته است؛ بازکردن تک‌تک صفحات تضمین جایگزین برای دانلود کامل نیست. مرورگر می‌تواند داده‌های سایت را پاک کند؛ درخواست نگهداری پایدار در مرورگرهای پشتیبان به‌صورت بهترین تلاش انجام می‌شود و موفقیت آن شرط کامل‌شدن دانلود نیست. پس از نصب، آماده‌بودن و وجود پاسخ‌ها را در همان محیطی که استفاده می‌کنید بررسی کنید.
- پاسخ تمرین‌ها و پیشرفت روی همان مرورگر و دستگاه ذخیره می‌شوند و همگام‌سازی ابری ندارند. برای نگهداری یا انتقال، از «دریافت نسخه‌ی پشتیبان» و «بازیابی از فایل پشتیبان» در همان بخش استفاده کنید؛ قالب فایل پشتیبان JSON است.
- سرویس‌ورکر در اجرای توسعه‌ی `npm run dev` خاموش است. بررسی واقعی آفلاین به build تولید و اجرای `npm run start` روی HTTPS یا localhost نیاز دارد. نمایش پنجره‌ی نصب نیز به پشتیبانی و معیارهای مرورگر بستگی دارد.

### ساخت و نگهداری نسخه‌ی آفلاین

`npm run build` پس از ساخت Next.js، فهرست `public/offline-manifest.json` و داده‌های لازم برای جابه‌جایی بین صفحات را زیر `public/offline-data/` تولید می‌کند. این خروجی‌ها در Git ثبت نمی‌شوند و در ساخت Docker همراه فایل‌های عمومی قرار می‌گیرند. فهرست فقط از مسیرهای عمومی ازپیش‌ساخته‌شده و دارایی‌های سمت مرورگر ساخته می‌شود؛ وجود مسیر عمومیِ پوشش‌داده‌نشده یا فایل مفقود، build را ناموفق می‌کند. مسیرهای منابع خصوصی و فایل‌های دانلودی وارد آن نمی‌شوند.

هر نسخه، HTML و پاسخ کامل RSC مربوط به همان build را همراه فایل‌های JavaScript، CSS، فونت، تصاویر و نمایه‌ی جستجو نگه می‌دارد. این تفکیک برای کارکرد هم‌زمان ورود مستقیم به صفحه و جابه‌جایی با App Router لازم است؛ کش‌کردن HTML به‌تنهایی کافی نیست. جستجو، فیلترها و صفحه‌بندی که داده‌ی خود را در مرورگر دارند، نشانی را با History API تغییر می‌دهند و درخواست رندر تازه نمی‌فرستند.

دانلودگر SHA-256 و اندازه‌ی پاسخ هر فایل را با فهرست مقایسه می‌کند؛ صفحه‌ی خطای آفلاین یا ترکیبی از دو build نمی‌تواند به‌جای فایل درست ثبت شود. تصاویر بسته‌ی کامل از نسخه‌ی متنیِ کدگذاری‌شده‌ی همان build دریافت می‌شوند تا بهینه‌سازی تصویر در مسیر میزبانی، بایت‌های آن‌ها را تغییر ندهد. پس از تبدیل به بایت‌های اصلی، اندازه و SHA-256 کنترل می‌شود و تصویر با نشانی و نوع اصلی در کش قرار می‌گیرد؛ کنترل صحت فایل حذف یا ضعیف نشده است. فقط بعد از بررسی پوشش کامل، اشاره‌گر نسخه‌ی فعال عوض می‌شود. وضعیت «آماده» هنگام بازکردن بخش مدیریت با کلیدهای واقعی Cache Storage تطبیق داده می‌شود. کش کامل با محدودیت ۳۲ صفحه/۲۴ ساعتِ کش مرور عادی حذف نمی‌شود. یک نسخه‌ی کامل قبلی و دارایی‌هایش برای زبانه‌های باز نگهداری می‌شود؛ به‌روزرسانی سرویس‌ورکر یا وصل‌شدن اینترنت نیز صفحه‌ی تمرین را به‌اجبار تازه نمی‌کند.

## فایل‌های دانلود و منابع پروژه

دانلودهای Word حذف شده‌اند. کتابخانه دو PDF نسخه‌ی ۲.۱ را برای دانلود رایگان ارائه می‌کند؛ مطالعه‌ی آنلاین نیز همچنان در دسترس است.

PDFهای تأییدشده‌ی کتاب (۲۵۴ صفحه) و دفتر تمرین (۲۲۶ صفحه) به‌ترتیب در `public/downloads/book.pdf` و `public/downloads/workbook.pdf` نگهداری می‌شوند. کنترل محتوا وجود هر دو فایل، اندازه و SHA-256 آن‌ها را بررسی می‌کند. فایل‌ها فقط با درخواست کاربر دانلود می‌شوند و در بسته‌ی آفلاین یا precache قرار نمی‌گیرند. فایل Word صرفاً ورودی محلی استخراج محتواست؛ `npm run extract` دیگر فایل منبع را در `public` کپی نمی‌کند.

دو PDF ترکیه که قبلاً ارائه شده‌اند، بدون تغییر در [پوشه‌ی محلی منابع KOSGEB](source-materials/kosgeb/README.md) نگهداری می‌شوند. این فایل‌ها تا تأیید صریح انتشار در مخزن عمومی، با `.gitignore` از Git کنار گذاشته شده‌اند؛ نبودنشان در CI یا clone تازه مانع اجرا نیست. پوشه‌ی منابع خارج از دارایی‌های عمومی و زمینه‌ی ساخت Docker است و هیچ پیوند، دانلود، ورودی جست‌وجو یا ارجاع تازه‌ای در وب‌سایت برای آن ساخته نشده است. فهرست منابع و ارجاعات موجود دوره تغییری نکرده‌اند. کنترل محتوا از بازگشت فایل‌های Word یا ورود PDFهای منبع به `public` جلوگیری می‌کند.

سرویس‌ورکر جدید، نسخه‌های کش‌شده‌ی قدیمی `book.docx` و `workbook.docx` را هنگام فعال‌شدن پاک می‌کند و درخواست دوباره‌ی آن‌ها را با وضعیت 410 پاسخ می‌دهد. سایر صفحات آفلاین و داده‌های یادگیری حفظ می‌شوند.

## مجوزها

- کدهای اصلی پروژه: تا زمان تصویب و انتشار فایل مجوز کد، وضعیت مجوز آن جداگانه اعلام خواهد شد.
- محتوای تألیفی دوره، شامل کتاب، دفتر تمرین و محتوای آموزشی سایت: هرگونه استفاده و بازنشر غیرتجاری آزاد و رایگان است و به اجازه‌ی جداگانه نیاز ندارد. حقوق استفاده‌ی تجاری برای مؤلف محفوظ است و استفاده‌ی تجاری نیازمند اجازه‌ی مؤلف است. متن کامل در [شرایط استفاده از محتوا](CONTENT-LICENSE.md) و بخش «استفاده و بازنشر محتوا» در صفحه‌ی درباره‌ی سایت آمده است.
- کامپوننت‌های اقتباس‌شده از Farsi UI تحت MIT هستند؛ جزئیات در `THIRD-PARTY-NOTICES.md` آمده است.
- فونت Vazirmatn تحت SIL Open Font License 1.1 توزیع می‌شود.

## یادداشت یادبود

متن صفحه‌ی یادبود در `app/memorial/page.tsx` نگهداری می‌شود. آخرین ویرایش صاحب پروژه بدون تغییر واژه‌ها حفظ شده است؛ پاراگراف‌های بلند جاستیفای و خط آخر آن‌ها وسط‌چین است. نشان کوچک شیر و خورشید کنار «به نام ایران» قرار دارد.

فایل `public/images/iran-lion-sun.svg` نسخه‌ی استاندارد و بدون تغییر از [FlagOfIran](https://flagofiran.com/fa/) است ([فایل اصلی](https://flagofiran.com/files/Flag_of_Iran.svg)). منبع، دارایی را با مجوز دامنه‌ی عمومی معرفی کرده است. تصویر روی خود سایت میزبانی می‌شود و به دریافت خارجی هنگام مشاهده‌ی صفحه نیاز ندارد.

## Learning platform checks

- `npm ci`, `npm run test:content`, `npm run test:presentation`, `npm run test:seo`, `npm run typecheck`, and `NEXT_PUBLIC_SITE_URL=http://localhost:3000 npm run build` validate the committed content and a local production build. CI runs these checks without private source documents.
- To regenerate content locally, place only the public book and workbook source DOCX files at the project root, then run `npm run extract` and `npm run build:search`. The private knowledge base is never an extraction input.
- The source has 280 numbered worksheets (226 core, 38 advanced, 16 optional). Continuation headings remain inside their worksheets. Chapter projects and integrated reviews are retained under the workbook's source guide; the library includes the book's shared glossary, bibliography, and appendices.
- Browser regressions: `npx playwright install chromium`; start the production build with `npm run start -- --port 3102`, then run `npm run test:browser`. Override `TEST_BASE_URL` and `NEXT_PUBLIC_SITE_URL` if needed. These checks cover multi-field persistence, clearing, backup restore, search, canonical URLs, installation lifecycle, memorial layout, retired downloads, source-file isolation, complete offline preparation, and the service-worker offline fallback. CI stops its own isolated origin before verifying cold launch, unseen routes, internal navigation and local learning operations offline.

## ساخت و استقرار روی دامنه‌ی عمومی

قبل از ساخت، `NEXT_PUBLIC_SITE_URL` را روی نشانی HTTPS همان محیط تنظیم کنید. برای نسخه‌ی عمومی برنچ `main`:

```bash
NEXT_PUBLIC_SITE_URL=https://iran-karafarin.com docker compose up --build -d
```

برای محیط آزمون برنچ `dev`:

```bash
NEXT_PUBLIC_SITE_URL=https://ka.artemisclinics.com docker compose up --build -d
```

فقط build با مبدأ `https://iran-karafarin.com` اجازه‌ی ایندکس محتوای عمومی را می‌دهد. محیط `dev` و هر مبدأ دیگری، هدر `X-Robots-Tag: noindex, follow` و متای `noindex` دارند و sitemap آن‌ها خالی است؛ دسترسی ربات‌ها باز می‌ماند تا این دستور را بخوانند. زیردامنه‌ی آزمون به دامنه‌ی اصلی هدایت نمی‌شود. در نسخه‌ی عمومی، صفحات جستجو، پیشرفت شخصی و راهنمای آفلاین `noindex` هستند و در sitemap قرار نمی‌گیرند. sitemap عمومی ۳۰۱ نشانی محتوایی دارد و برای صفحات بدون تاریخ ویرایش واقعی، تاریخ ساخت را به‌عنوان `lastmod` اعلام نمی‌کند.

برای ساخت مستقیم با npm یا در پنل هاست، همین متغیر را به محیط اجرای `npm run build` بدهید. آدرس‌های canonical، `sitemap.xml`، `robots.txt` و تصویر اشتراک‌گذاری از همین مقدار ساخته می‌شوند. پس از تغییر دامنه، دوباره build بگیرید. ساخت بدون مقدار صریح متوقف می‌شود. برای build محلی، مقدار `http://localhost:3000` را وارد کنید.

در build عمومی، درخواست با میزبان `www.iran-karafarin.com` با پاسخ `308` و حفظ مسیر و query به دامنه‌ی بدون `www` هدایت می‌شود.

برنامه با دریافت `X-Forwarded-Proto: http` از پروکسی، درخواست را با پاسخ `308` و با حفظ مسیر و query به دامنه‌ی HTTPS که هنگام build تعیین شده هدایت می‌کند. اگر Nginx مستقیماً درخواست عمومی را دریافت می‌کند، در بلوک `location` متصل به Next.js از `proxy_set_header X-Forwarded-Proto $scheme;` استفاده کنید. اگر Cloudflare قبل از Nginx قرار دارد، پروکسی باید پروتکل عمومی فرستاده‌شده از ورودی مورداعتماد را به برنامه برساند. هدایت مختص همان hostname در Cloudflare یا در ورودی Nginx نیز می‌تواند پیش از رسیدن درخواست به برنامه انجام شود.

### کنترل پس از انتشار

مسیر قدیمی `/course` اکنون یک route مستقل سمت سرور با پاسخ 308 و حفظ query است؛ به تنظیمات redirect میزبان وابسته نیست. مسیرهای فصل‌ها تغییر نکرده‌اند.

پس از موفقیت دیپلوی production در پنل Hostinger، از Actions → Production deployment smoke → Run workflow (برنچ main) استفاده کنید، یا از ریشه‌ی نسخه‌ی منتشرشده دستور زیر را اجرا کنید:

```bash
node scripts/check-production-deployment.mjs
```

این کنترل فقط دامنه‌ی عمومی را بررسی می‌کند، به نصب مرورگر یا وابستگی‌ها نیاز ندارد و در صورت شکست با exit code غیرصفر پایان می‌یابد. مسیرهای اصلی، هدایت‌های دائمی، canonical، robots، sitemap، سرویس‌ورکر، نمونه‌ی صحت بایت‌های بسته‌ی آفلاین و HEAD فایل‌های PDF بررسی می‌شوند. اگر میزبان رویداد GitHub deployment_status موفق با environment_url دقیق دامنه‌ی عمومی ارسال کند، workflow خودکار اجرا می‌شود. در انتشار دستی Hostinger بدون این رویداد، اجرای دستی پس از دیپلوی لازم است؛ push به main به معنی تکمیل دیپلوی نیست. این بررسی جایگزین تست مرورگر یا آزمون کامل آفلاین نیست.

## هویت بصری وب‌سایت

نشان تأییدشده‌ی «کارآفرینی و امید» در سربرگ، فوتر، فاوآیکون، آیکون نصب و تصویر اشتراک‌گذاری پیوندها استفاده می‌شود. فایل اصلی برداری، خروجی‌های PNG و WebP، اندازه‌ها و روش بازتولید در [راهنمای دارایی‌های برند](docs/brand-assets.md) آمده‌اند.

## نسخه محتوای آموزشی

نسخه تأییدشده توسط صاحب محتوا **۲.۱** است و عنوان نسخه در راهنمای منابع سایت نمایش داده می‌شود. محتوای وب، ارجاعات فصل‌ها و فهرست منابع در این تغییر بازتولید نشده‌اند. دانلودهای عمومی فقط شامل دو PDF نهایی نسخه‌ی ۲.۱ هستند. هسته دانشی همچنان خصوصی است و منتشر نمی‌شود.


## آمار بازدید اختیاری (GA4)

متغیر محیط اجرای Node.js در Hostinger: `GA_MEASUREMENT_ID`؛ مقدار پیش‌فرض خالی و غیرفعال است. برای Docker Compose نیز این متغیر به کانتینر اجرای برنامه منتقل می‌شود. از شناسه واقعی در Git استفاده نکنید. بعد از تغییر ENV، برنامه/کانتینر را مجدداً راه‌اندازی کنید؛ شناسه از مسیر پویا و بدون کش `/api/analytics-config` خوانده می‌شود و نیاز به بازسازی محتوای آفلاین ندارد. مبدأ build و مرورگر هر دو باید `https://iran-karafarin.com` باشند.

**قبل از فعال‌سازی در GA4:** از Admin → Data Streams → Web → Enhanced measurement، Enhanced Measurement را خاموش کنید؛ page view و کلیک دانلود PDF دستی ارسال می‌شوند و فعال‌بودن History Changes باعث شمارش دوباره می‌شود. Google signals و امکانات تبلیغاتی را نیز غیرفعال نگه دارید. تگ فقط پس از موافقت مخاطب بارگذاری می‌شود. مسیر جستجو، پیشرفت، یادبود و آفلاین از page view دستی کنار گذاشته شده‌اند؛ هیچ متن تمرین، یادداشت، پارامتر جستجو یا شناسه کاربری ارسال نمی‌شود. گزارش‌ها صرفاً بازدید آموزشی کاربران موافق و آنلاین را منعکس می‌کنند؛ نصب تنها هنگام دریافت رویداد واقعی appinstalled و دانلود به معنای کلیک است، نه تکمیل انتقال فایل.

برای کنترل: قبل از رضایت و بعد از رد یا لغو، هیچ درخواست Analytics نباید ارسال شود؛ پس از پذیرش، Tag Assistant و Realtime را برای دامنه اصلی بررسی کنید. تغییر فصل باید یک page_view داشته باشد. dev و localhost حتی با ENV پر نباید تگ را بارگذاری کنند. استفاده‌ی آفلاین نباید به Analytics وابسته باشد.

### Advanced companion calculator checks

`npm run test:content` also tests the optional Advanced calculator from the generated ZIP with Python 3 (standard library only). Set `PYTHON` to your Python executable if needed. Python is required for this development check, not for building the ZIP, using the site, or using the companion without code execution.

### Companion workshop v2

The Advanced ZIP includes a deterministic, macro-free 24-month financial workbook, workshop guides and editable templates. The Node-only build also exposes the allowlisted package entries individually under `public/downloads/hamrah-resources/{personal,advanced}/`; these are generated, never committed, and excluded from the automatic offline inventory. Each public file must match its ZIP entry byte for byte. The Hamrah page provides a copyable, provider-specific Personal starter prompt and a free email-request invitation for Advanced (the Advanced archive includes the provider-specific starter instructions). The direct Advanced artifact URLs remain public by design, but are not promoted by the normal website or agent discovery flow. The shared Advanced offer inventory in companion/advanced/offer.json drives the visible description and email template; the build checks its complete exclusive-resource coverage and package counts. The stable email subject supports inbox filtering; the optional existing consent-gated production analytics records only the request click, not the email, body or delivery. The service is not integrated with the user's account. Python's standard-library CI check evaluates the emitted spreadsheet formula subset against synthetic fixtures; it does not certify external model behavior or the Excel UI. No external AI API or runtime spreadsheet dependency is required.
