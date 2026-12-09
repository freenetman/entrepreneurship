import { pageMetadata } from '@/lib/seo';
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Button } from "@/components/ui";

export const metadata: Metadata = pageMetadata({
  path: "/memorial",
  title: "به یاد جانفدایان راه آزادی",
  description: "برای حفظ یاد و مهر انسان‌های آزاده‌ی ایران و پیوند دادن آن یاد با مسئولیت ما در برابر آینده.",
});

export default function MemorialPage() {
  return (
    <article className="memorial-page-shell">
      <div className="memorial-page-card">
        <div className="memorial-page-kicker">
          <p>به نام ایران</p>
          <Image src="/images/iran-lion-sun.svg" width={49} height={28} alt="" aria-hidden="true" className="h-auto w-[42px] shrink-0 sm:w-[49px]" />
        </div>
        <h1 className="memorial-page-title">به یاد جانفدایان راه آزادی</h1>
        <div className="memorial-page-divider" />
        <p className="memorial-page-lead">این مجموعه‌ی آموزشی بهانه‌ایست برای یادآوری ارزش‌هایی که تکه‌پاره‌های وجودمان در دی‌ماه خونین 1404 با جان‌فشانی خود انشا کردند. کارآفرینان حقیقی که ارزشهای بنیادین را بازآفرینی کردند و دوباره در سرزمینمان بذر امید کاشتند.</p>
      </div>

      <div className="memorial-page-reflection">
        <p>این یادبود نه برای یادآوری اندوه، که برای حفظ یاد و مهر انسان‌های آزاده‌ی ایران است و پیوند دادنِ آن یاد با مسئولیتِ ما در برابر آینده. این مجموعه تلاشی کوچک برای در دسترس قرار دادن رایگان این دانش است؛ دانشی برای ساختن. به‌ویژه برای نسلی که آینده ایران را خواهد ساخت.</p>
      </div>

      <section aria-labelledby="mehdi-letter-title" className="memorial-page-postscript">
        <p className="memorial-page-postscript-label">پی‌نوشت</p>
        <h2 id="mehdi-letter-title">مهدی‌نامه!</h2>
        <div className="memorial-page-postscript-copy">
          <p>خیلی توی ذوقم خورد وقتی فهمیدم که حتی نباید همچین چیزی را به زبان بیاورم! راستش را بخواهی بخشی از دوران کودکی ام را فکر میکردم شاید شانسی برای آن مهدیِ اصلی بودن دارم! همان منجی که همه منتظرش هستند. با تقویم قمری هم که متولد نیمه شعبانم! جور در می آمد، خوشم هم می آمد. دروغ چرا، چند بار هم دعای فرج را به خودم گرفتم! بزرگتر که شدم متوجه شدم ناجی خودم هم به زور و زحمت بتوانم بشوم، آنهم شاااید!</p>
          <p>هرچه بزرگتر شدم بیشتر فهمیدم که چقدر تنهایم و تنهاییم. تو هم تنهایی عزیزِ دلِ من. آنها که رفتند هم تنها بودند. اصلا همه باهم تنهاییم. با دردهایمان تنهاییم، اما هم دردیم! دردهای مشترکمان ما را به هم پیوند میدهد. آن‌هم چه دردهایی... آه! عزیزانم چه درهایی... فریاد میزنم آی! دردمان مشترک است ای رفتگان تنها و ای تنهایانِ بازمانده. نه! زخمهایمان خوب نمی‌شود، فراموش هم نخواهند شد.</p>
          <p className="memorial-page-closing">اما خوب نگاه کن! جوانه زده شاخه امید، شکوفه در راه است. منجی تو هستی، باورش کن.</p>
        </div>
      </section>

      <div className="memorial-page-back">
        <Button asChild variant="outline"><Link href="/">بازگشت به صفحه اصلی</Link></Button>
      </div>
    </article>
  );
}
