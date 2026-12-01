import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Button } from "@/components/ui";

export const metadata: Metadata = {
  title: "به یاد جانفدایان راه آزادی",
  description: "برای حفظ یاد و مهر انسان‌های آزاده‌ی ایران و پیوند دادن آن یاد با مسئولیت ما در برابر آینده.",
};

export default function MemorialPage() {
  return (
    <article className="mx-auto max-w-3xl px-4 py-14 sm:px-6 sm:py-20">
      <div className="rounded-3xl bg-[#24292b] px-5 py-9 text-[#f6f3ec] sm:px-10 sm:py-14">
        <div className="flex items-center justify-center gap-4 sm:gap-5">
          <Image src="/images/iran-lion-sun.svg" width={49} height={28} alt="پرچم شیر و خورشید ایران" className="h-auto w-[42px] shrink-0 sm:w-[49px]" />
          <p className="text-center text-base text-[#d8cbb5]">به نام ایران</p>
          <Image src="/images/iran-lion-sun.svg" width={49} height={28} alt="" aria-hidden="true" className="h-auto w-[42px] shrink-0 sm:w-[49px]" />
        </div>
        <h1 className="mt-4 text-center text-2xl font-bold leading-[1.7] sm:text-4xl">به یاد جانفدایان راه آزادی</h1>
        <div className="mx-auto my-7 h-px max-w-24 bg-white/20" />
        <p className="mx-auto max-w-[38rem] text-justify text-base leading-9 text-white/85 [text-align-last:center] sm:text-lg sm:leading-10">این مجموعه‌ی آموزشی بهانه‌ایست برای یادآوری ارزش‌هایی که تکه‌پاره‌های وجودمان در دی‌ماه خونین 1404 با جان‌فشانی خود انشا کردند. کارآفرینان حقیقی که ارزشهای بنیادین را بازآفرینی کردند و دوباره در سرزمینمان دانه‌های امید کاشتند.</p>
      </div>
      <div className="mx-auto mt-9 max-w-[38rem] text-justify text-base leading-9 text-muted-foreground [text-align-last:center]">
        <p>این یادبود نه برای یادآوری اندوه، که برای حفظ یاد و مهر انسان‌های آزاده‌ی ایران است و پیوند دادنِ آن یاد با مسئولیتِ ما در برابر آینده. این مجموعه تلاشی کوچک برای در دسترس قرار دادن  رایگان این دانش است؛ دانشی برای ساختن. به‌ویژه برای نسلی که آینده ایران را خواهد ساخت.</p>
      </div>
      <section aria-labelledby="mehdi-letter-title" className="mt-12 border-t border-border pt-9 text-center sm:mt-16 sm:pt-12">
        <p className="mb-2 text-sm text-muted-foreground">پی‌نوشت</p>
        <h2 id="mehdi-letter-title" className="text-2xl font-bold text-foreground">مهدی‌نامه!</h2>
        <div className="mx-auto mt-6 max-w-[38rem] space-y-6 text-justify text-base leading-9 text-muted-foreground [text-align-last:center]">
          <p>خیلی توی ذوقم خورد وقتی فهمیدم که حتی نباید همچین چیزی را به زبان بیاورم! راستش را بخواهی بخشی از دوران کودکی ام را فکر میکردم شاید شانسی برای آن مهدیِ اصلی بودن دارم! همان منجی که همه منتظرش هستند. با تقویم قمری هم که متولد نیمه شعبانم! جور در می آمد، خوشم هم می آمد. دروغ چرا، چند بار هم دعای فرج را به خودم گرفتم! بزرگتر که شدم متوجه شدم ناجی خودم هم به زور و زحمت بتوانم بشوم، آنهم شاااید!</p>
          <p>هرچه بزرگتر شدم بیشتر فهمیدم که چقدر تنهایم و تنهاییم. تو هم تنهایی عزیزِ دلِ من. آنها که رفتند هم تنها بودند. اصلا همه باهم تنهاییم. با دردهایمان تنهاییم، اما هم دردیم! دردهای مشترکمان ما را به هم پیوند میدهد. آن‌هم چه دردهایی... آه! عزیزانم چه درهایی... فریادم میزنم آی! دردمان مشترک است ای رفتگان تنها و ای تنهایانِ بازمانده. نه! زخمهایمان خوب نمی‌شود، فراموش هم نخواهند شد.</p>
          <p className="text-center"> <strong>اما خوب نگاه کن! جوانه زده شاخه امید، شکوفه در راه است. منجی تو هستی، باورش کن.</strong></p>
        </div>
      </section>
      <div className="mt-10 flex justify-center"><Button asChild variant="outline"><Link href="/">بازگشت به صفحه اصلی</Link></Button></div>
    </article>
  );
}
