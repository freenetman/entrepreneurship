import type { InstallPlatform } from '@/lib/pwa-install';

const platformNames: Record<InstallPlatform, string> = {
  ios: 'آیفون و آیپد',
  android: 'گوشی اندرویدی',
  desktop: 'رایانه',
};

function PlatformSteps({ platform }: { platform: InstallPlatform }) {
  if (platform === 'ios') return <ol className="pwa-steps">
    <li>همین سایت را در Safari باز کنید و «اشتراک‌گذاری» (Share) را بزنید؛ ممکن است داخل منوی صفحه باشد.</li>
    <li>«افزودن به صفحهٔ اصلی» (Add to Home Screen) را انتخاب کنید. اگر دیده نمی‌شود، گزینه‌های بیشتر یا Edit Actions را باز کنید.</li>
    <li>اگر «Open as Web App» نمایش داده شد، آن را روشن کنید و «افزودن» (Add) را بزنید.</li>
  </ol>;
  if (platform === 'android') return <ol className="pwa-steps">
    <li>سایت را در Chrome باز کنید؛ اگر داخل پیام‌رسان هستید، پیوند را در مرورگر باز کنید.</li>
    <li>از منوی سه‌نقطه، «نصب برنامه» (Install app) یا «افزودن به صفحهٔ اصلی» (Add to Home screen) را انتخاب کنید.</li>
    <li>نصب را تأیید کنید و بعد از آن، برنامه را از نشان «کارآفرینی» باز کنید.</li>
  </ol>;
  return <ol className="pwa-steps">
    <li>در Chrome یا Edge، نشان نصب کنار نوار نشانی یا گزینهٔ نصب برنامه در منوی مرورگر را انتخاب کنید.</li>
    <li>در Chrome ممکن است این گزینه زیر «Cast, save, and share» با نام «Install page as app» باشد. در Safari مک، از منوی اشتراک‌گذاری «Add to Dock» را انتخاب کنید.</li>
    <li>نصب را تأیید کنید؛ سپس برنامه را از فهرست برنامه‌ها یا Dock باز کنید.</li>
  </ol>;
}

export function OfflineInstructions() {
  return <div className="pwa-offline-help">
    <h3>قبل از قطع اینترنت</h3>
    <p>در «پیشرفت من»، دکمهٔ «آماده‌سازی همهٔ بخش‌ها برای آفلاین» را بزنید و این صفحه را تا نمایش پیام آماده‌بودن باز نگه دارید. پس از آن، همهٔ فصل‌ها و تمرین‌ها، جستجو، واژه‌نامه و پیشرفت در همین مرورگر یا وب‌اپ بدون اینترنت کار می‌کنند؛ لازم نیست تک‌تک صفحه‌ها را باز کنید.</p>
    <p>نصب برنامه اختیاری است و به‌تنهایی محتوا را دانلود نمی‌کند. اگر دانلود متوقف شد، از همان بخش ادامه دهید. بدون آماده‌سازی کامل، دسترسی فقط به برخی صفحه‌های اخیراً بازشده ممکن است.</p>
    <p>لینک‌های بیرونی و فایل‌های دانلودی جدا هستند. برای دریافت نسخهٔ تازه، «بررسی نسخهٔ تازه» را بزنید. پاک‌شدن داده‌های سایت یا کمبود فضای دستگاه ممکن است محتوای آفلاین را حذف کند.</p>
    <p>پاسخ‌ها و پیشرفت روی همین دستگاه و مرورگر ذخیره می‌شوند و همگام‌سازی ابری ندارند. برای نگهداری یا انتقال آن‌ها، از «خروجی JSON» در مدیریت داده‌ها استفاده کنید؛ پس از نصب هم وجود پاسخ‌ها را بررسی کنید.</p>
  </div>;
}

export function InstallInstructions({ platform, installed, secure }: {
  platform: InstallPlatform;
  installed: boolean;
  secure: boolean;
}) {
  return <div className="pwa-instructions">
    {!secure && <p className="pwa-notice">برای نصب و استفادهٔ آفلاین، سایت را با نشانی امن HTTPS در مرورگر باز کنید.</p>}
    {installed
      ? <p>برای دفعات بعد، نشان «کارآفرینی» را در صفحهٔ اصلی یا فهرست برنامه‌های دستگاه پیدا کنید.</p>
      : <>
        <h3>نصب روی {platformNames[platform]}</h3>
        <PlatformSteps platform={platform} />
        <p>اگر گزینهٔ نصب موجود نیست، مرورگر را به‌روز کنید یا سایت را در Safari، Chrome یا Edge باز کنید. تا آن زمان می‌توانید از خود وب‌سایت استفاده کنید.</p>
        <details className="pwa-other-platforms">
          <summary>راهنمای دستگاه‌های دیگر</summary>
          {(['ios', 'android', 'desktop'] as const).filter(item => item !== platform).map(item => <section key={item}>
            <h4>{platformNames[item]}</h4><PlatformSteps platform={item} />
          </section>)}
        </details>
      </>}
    <OfflineInstructions />
  </div>;
}
