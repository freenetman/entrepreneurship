import type { InstallPlatform } from '@/lib/pwa-install';

const platformNames: Record<InstallPlatform, string> = {
  ios: 'آیفون و آیپد',
  android: 'گوشی اندرویدی',
  desktop: 'رایانه',
};

function PlatformSteps({ platform }: { platform: InstallPlatform }) {
  if (platform === 'ios') return <ol className="pwa-steps">
    <li>در Safari، «اشتراک‌گذاری» را بزنید.</li>
    <li>«افزودن به صفحه‌ی اصلی» را انتخاب کنید و «افزودن» را بزنید.</li>
  </ol>;
  if (platform === 'android') return <ol className="pwa-steps">
    <li>سایت را در Chrome باز کنید و منوی سه‌نقطه را بزنید.</li>
    <li>«نصب برنامه» یا «افزودن به صفحه‌ی اصلی» را انتخاب و تأیید کنید.</li>
  </ol>;
  return <ol className="pwa-steps">
    <li>در Chrome یا Edge، نشان نصب کنار نوار نشانی یا گزینه‌ی نصب در منو را بزنید.</li>
    <li>نصب را تأیید کنید و برنامه را از فهرست برنامه‌ها باز کنید.</li>
  </ol>;
}

export function OfflineInstructions() {
  return <div className="pwa-offline-help">
    <h3>قبل از قطع اینترنت</h3>
    <p>در صفحه‌ی «درباره»، «آماده‌سازی آفلاین» را بزنید و تا پایان صبر کنید. لازم نیست صفحه‌ها را جداگانه باز کنید.</p>
    <p>نصب برنامه اختیاری است و به‌تنهایی محتوا را دانلود نمی‌کند. پاسخ‌ها و پیشرفت همگام‌سازی ابری ندارند؛ برای انتقال، از «دریافت نسخه‌ی پشتیبان» در بخش مدیریت داده‌ها استفاده کنید. پیوندهای بیرونی و فایل‌های دانلودی آفلاین نیستند.</p>
  </div>;
}

export function InstallInstructions({ platform, installed, secure }: {
  platform: InstallPlatform;
  installed: boolean;
  secure: boolean;
}) {
  return <div className="pwa-instructions">
    {!secure && <p className="pwa-notice">برای نصب و استفاده‌ی آفلاین، سایت را با نشانی امن HTTPS در مرورگر باز کنید.</p>}
    {installed
      ? <p>برای دفعات بعد، نشان «کارآفرینی» را در صفحه‌ی اصلی یا فهرست برنامه‌های دستگاه پیدا کنید.</p>
      : <>
        <h3>نصب روی {platformNames[platform]}</h3>
        <PlatformSteps platform={platform} />
        <p>اگر گزینه‌ی نصب موجود نیست، مرورگر را به‌روز کنید یا سایت را در Safari، Chrome یا Edge باز کنید. تا آن زمان می‌توانید از سایت در مرورگر استفاده کنید.</p>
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
