import type { Metadata } from "next";
import Link from "next/link";
import { Button } from "@/components/ui";

export const metadata: Metadata = {
  title: "به یاد جانفشانان راه آزادی",
  description: "برای حفظ یاد و مهر انسان‌های آزاده‌ی ایران و پیوند دادن آن یاد با مسئولیت ما در برابر آینده.",
};

export default function MemorialPage() {
  return (
    <article className="mx-auto max-w-3xl px-4 py-14 sm:px-6 sm:py-20">
      <div className="rounded-3xl bg-[#24292b] px-5 py-9 text-[#f6f3ec] sm:px-10 sm:py-14">
        <p className="text-center text-base text-[#d8cbb5]">به نام ایران</p>
        <h1 className="mt-4 text-center text-2xl font-bold leading-[1.7] sm:text-4xl">به یاد جانفشانان راه آزادی</h1>
        <div className="mx-auto my-7 h-px max-w-24 bg-white/20" />
        <p className="text-start text-base leading-9 text-white/85 sm:text-lg sm:leading-10">این مجموعه آموزشی را بهانه می‌کنم برای یادآوری ارزشهای بازتعریف شده‌ای که تکه پاره های وجودمان که در دی‌ماه خونین 1404 با جان فشانی آفریدند. کارآفرینان حقیقی که ارزشهای بنیادین را بازآفرینی کردند و دوباره در سرزمینمان دانه‌های امید کاشتند.</p>
      </div>
      <div className="mt-9 text-base leading-9 text-muted-foreground">
        <p>این یادبود نه برای یادآوری اندوه، که برای حفظ یاد و مهر انسان‌های آزاده‌ی ایران است. و پیوند دادن آن یاد با مسئولیت ما در برابر آینده. این مجموعه تلاشی کوچک برای رایگان و در دسترس قرار دادن دانش است؛ به‌ویژه برای نسلی که آینده ایران را خواهد ساخت.</p>
      </div>
      <section aria-labelledby="mehdi-letter-title" className="mt-12 border-t border-border pt-9 sm:mt-16 sm:pt-12">
        <p className="mb-2 text-sm text-muted-foreground">پی‌نوشت</p>
        <h2 id="mehdi-letter-title" className="text-2xl font-bold text-foreground">مهدی نامه</h2>
        <div className="mt-6 space-y-6 text-base leading-9 text-muted-foreground">
          <p>توی ذوقم خورد وقتی فهمیدم که حتی نباید همچین چیزی را بگویم! کودکی ام فکر میکردم شاید شانسی برای مهدیِ اصلی بودن دارم! همان منجی که همه منتظرش هستند. خب به تاریخ قمری متولد نیمه شعبان بودم، آخر جور در می آمد. خوشم هم می آمد. دروغ چرا چند بار هم دعای فرج را به خودم گرفتم! بزرگتر که شدم متوجه شدم ناجی خودم هم به زور و زحمت، آنهم شاید بتوانم بشوم!</p>
          <p>هرچه بزرگتر شدم بیشتر فهمیدم که تنهایم. تو هم تنهایی عزیز من. آنها که رفتند هم تنها بودند. همه باهم تنهاییم. همه با دردهایمان تنهاییم، اما هم دردیم. درد مشترک ما را به هم پیوند میدهد. آن‌هم چه دردهایی... آه عزیزانم چه درهایی. دردمان مشترک است ای تنهایان رفته و ای تنهایان مانده. زخمهایمان خوب نمی‌شود، فراموش هم نمی‌شود. اما خوب نگاه کن! جوانه زده شاخه امید، شکوفه در راه است. تو منجی هستی، باورش کن.</p>
        </div>
      </section>
      <div className="mt-10 flex justify-center"><Button asChild variant="outline"><Link href="/">بازگشت به صفحه اصلی</Link></Button></div>
    </article>
  );
}
