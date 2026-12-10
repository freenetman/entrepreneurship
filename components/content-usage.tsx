import { CONTACT_EMAIL } from '@/lib/site-identity';

export function ContentUsage() {
  return (
    <div className="about-prose">
      <p>
        هرگونه استفاده‌ی غیرتجاری از محتوای تألیفی این دوره، شامل کتاب، دفتر تمرین و محتوای آموزشی سایت، <strong>آزاد و رایگان است</strong>. این اجازه، تکثیر و بازنشر، آموزش، ترجمه، اقتباس و ویرایش غیرتجاری را نیز در بر می‌گیرد و به دریافت اجازه‌ی جداگانه نیاز ندارد.
      </p>
      <p>
        <strong>حقوق استفاده‌ی تجاری برای مؤلف محفوظ است.</strong> استفاده‌ی تجاری نیازمند اجازه‌ی مؤلف است؛ برای هماهنگی به <a href={'mailto:' + CONTACT_EMAIL} className="about-text-link" dir="ltr">{CONTACT_EMAIL}</a> ایمیل بزنید.
      </p>
      <p className="about-source-note">
        این شرایط درباره‌ی محتوای تألیفی دوره است. منابع، تصاویر، فونت‌ها و دیگر آثار متعلق به اشخاص ثالث، تابع شرایط صاحبان حقوق خود هستند.
      </p>
    </div>
  );
}
