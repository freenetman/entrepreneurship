import type { Metadata } from "next";
import Link from "next/link";
import { Button } from "@/components/ui";

export const metadata: Metadata = {
  title: "یادبود جاویدنامان",
  description: "یادداشتی به احترام جوانانی که در دی‌ماه جان خود را از دست دادند.",
};

export default function MemorialPage() {
  return (
    <article className="mx-auto max-w-3xl px-4 py-14 sm:px-6 sm:py-20">
      <div className="rounded-3xl bg-[#24292b] px-6 py-10 text-[#f6f3ec] sm:px-10 sm:py-14">
        <p className="text-center text-sm text-[#d8cbb5]">به یاد جاویدنامان</p>
        <h1 className="mt-4 text-center text-3xl font-bold leading-[1.6] sm:text-4xl">یادشان را با خود به آینده می‌بریم.</h1>
        <div className="mx-auto my-7 h-px max-w-24 bg-white/20" />
        <p className="text-center text-base leading-9 text-white/85 sm:text-lg">این مجموعه آموزشی را به یاد جوانانی تقدیم می‌کنیم که در کشتار دی‌ماه جان خود را از دست دادند؛ انسان‌هایی که فرصت زندگی، آموختن و ساختن آینده از آنان گرفته شد.</p>
        <p className="mt-5 text-center text-sm leading-8 text-white/65">امید که هیچ نسلی ناچار نباشد برای حق زندگی و ساختن آینده بهای چنین سنگینی بپردازد؛ و دانایی، آزادی اندیشه و فرصت یادگیری برای همگان در دسترس باشد.</p>
      </div>
      <div className="mt-9 space-y-5 text-base leading-9 text-muted-foreground">
        <p>این یادبود نه برای بهره‌برداری از اندوه، که برای حفظ یاد انسان‌ها و پیوند دادن آن یاد با مسئولیت ما در برابر آینده است. این وب‌سایت تلاشی کوچک برای رایگان و در دسترس قرار دادن دانش است؛ به‌ویژه برای جوانانی که می‌خواهند بیاموزند، مسئله‌ای را حل کنند و چیزی سودمند بسازند.</p>
        <p>نام و تصویر هیچ‌یک از جاویدنامان در این نسخه درج نشده است. هرگونه افزودن نام، تصویر یا روایت شخصی باید با بررسی دقیق صحت اطلاعات و رعایت حرمت و خواست خانواده‌ها انجام شود.</p>
      </div>
      <div className="mt-10 flex justify-center"><Button asChild variant="outline"><Link href="/">بازگشت به صفحه اصلی</Link></Button></div>
    </article>
  );
}
