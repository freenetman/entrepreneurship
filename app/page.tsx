import Link from "next/link";
import { MemorialBanner } from "@/components/site";
import { Badge, Button, Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui";

const learningPaths = [
  { number: "۰۱–۰۸", title: "از شناخت تا طراحی", description: "از شناخت مسیر کارآفرینی و کشف فرصت تا اعتبارسنجی، مدل کسب‌وکار، بازار، حقوق، اخلاق، بازاریابی و فروش." },
  { number: "۰۹–۱۶", title: "از شبکه‌سازی تا رشد پایدار", description: "از سرمایه رابطه‌ای و مدیریت مالی تا تأمین مالی، نوآوری، مالکیت فکری، عملیات، تاب‌آوری و برنامه کسب‌وکار." },
];
const resources = [
  { value: "۱۶", label: "فصل آموزشی" },
  { value: "۲۸۰", label: "برگه تمرین" },
  { value: "۱۶", label: "پروژه فصلی" },
];

export default function HomePage() {
  return (
    <>
      <div className="mx-auto max-w-6xl px-4 pt-5 sm:px-6 sm:pt-7"><MemorialBanner /></div>
      <section className="mx-auto grid max-w-6xl gap-10 px-4 pb-16 pt-14 sm:px-6 sm:pt-20 lg:grid-cols-[1.2fr_0.8fr] lg:items-center lg:pb-24">
        <div>
          <Badge variant="outline" className="mb-5 border-primary/25 bg-primary/5 text-primary">مجموعه آموزشی مستقل و رایگان</Badge>
          <h1 className="max-w-3xl text-3xl font-bold leading-[1.55] tracking-tight sm:text-4xl lg:text-5xl">یاد بگیریم، <span className="text-primary">بسازیم</span> و امکان ساختن را گسترش دهیم.</h1>
          <p className="mt-5 max-w-2xl text-base leading-9 text-muted-foreground sm:text-lg">یک دوره جامع و کاربردی برای فارسی‌زبانان؛ از شناخت کارآفرینی و کشف فرصت تا طراحی، راه‌اندازی و اداره یک کسب‌وکار پایدار. بدون هزینه و بدون نیاز به ثبت‌نام.</p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Button asChild size="lg"><Link href="/course">شروع یادگیری <span aria-hidden="true">←</span></Link></Button>
            <Button asChild variant="outline" size="lg"><Link href="/workbook">دفتر تمرین</Link></Button>
          </div>
          <div className="mt-8 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-muted-foreground">
            <span className="inline-flex items-center gap-2"><span className="size-1.5 rounded-full bg-primary" /> دسترسی رایگان</span>
            <span className="inline-flex items-center gap-2"><span className="size-1.5 rounded-full bg-primary" /> بدون ثبت‌نام</span>
            <span className="inline-flex items-center gap-2"><span className="size-1.5 rounded-full bg-primary" /> مناسب مطالعه با موبایل</span>
          </div>
        </div>
        <Card className="border-[#e2ded4] bg-[#fffefa] p-5 sm:p-7">
          <CardHeader className="p-0">
            <p className="text-xs font-medium text-primary">نقشه کلی دوره</p>
            <CardTitle className="text-xl">از یک پرسش تا یک برنامه قابل دفاع</CardTitle>
            <CardDescription>یادگیری مرحله‌به‌مرحله؛ هر فصل با یک تصمیم، تمرین یا خروجی عملی همراه است.</CardDescription>
          </CardHeader>
          <CardContent className="p-0">
            <div className="mt-2 space-y-3">
              {[["۱", "شناخت مسئله و فرصت"], ["۲", "اعتبارسنجی و طراحی مدل"], ["۳", "بازار، مالی و سازمان‌دهی"], ["۴", "رشد، تاب‌آوری و برنامه نهایی"]].map(([n, label]) => (
                <div key={n} className="flex items-center gap-3 rounded-xl border border-border/80 bg-background px-3 py-3">
                  <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-primary/10 text-sm font-semibold text-primary">{n}</span>
                  <span className="text-sm font-medium">{label}</span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </section>

      <section id="course" className="scroll-mt-24 border-y border-border bg-[#f0eee8] py-16 sm:py-20">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="max-w-2xl">
            <p className="text-sm font-semibold text-primary">مسیر یادگیری</p>
            <h2 className="mt-2 text-2xl font-bold leading-relaxed sm:text-3xl">شانزده فصل، یک مسیر پیوسته</h2>
            <p className="mt-3 text-sm leading-8 text-muted-foreground">قرار نیست فقط مفاهیم را بخوانید؛ در طول مسیر، مسئله‌ها را بررسی می‌کنید، فرض‌ها را می‌آزمایید و تصمیم‌های کسب‌وکار خود را می‌سازید.</p>
          </div>
          <div className="mt-5">
            <Button asChild><Link href="/course">مشاهده تمام فصل‌ها ←</Link></Button>
          </div>
          <div className="mt-8 grid gap-4 md:grid-cols-2">
            {learningPaths.map((path) => (
              <Card key={path.number} className="gap-3 p-5 sm:p-6">
                <CardHeader className="p-0">
                  <Badge variant="secondary" className="mb-1">فصل‌های {path.number}</Badge>
                  <CardTitle className="text-lg">{path.title}</CardTitle>
                  <CardDescription>{path.description}</CardDescription>
                </CardHeader>
              </Card>
            ))}
          </div>
        </div>
      </section>

      <section id="resources" className="mx-auto max-w-6xl scroll-mt-24 px-4 py-16 sm:px-6 sm:py-20">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div><p className="text-sm font-semibold text-primary">منابع یادگیری</p><h2 className="mt-2 text-2xl font-bold sm:text-3xl">برای مطالعه، تمرین و اجرا</h2></div>
          <p className="max-w-xl text-sm leading-8 text-muted-foreground">محتوا در قالب‌های مختلف آماده دسترسی خواهد بود؛ می‌توانید آنلاین بخوانید یا نسخه‌های قابل دانلود و چاپ را دریافت کنید.</p>
        </div>
        <div className="mt-8 grid gap-4 sm:grid-cols-3">
          {resources.map((item) => (
            <Card key={item.label} className="p-5"><CardContent className="flex items-center gap-4 p-0"><span className="text-3xl font-bold tabular-nums text-primary">{item.value}</span><span className="text-sm text-muted-foreground">{item.label}</span></CardContent></Card>
          ))}
        </div>
        <div className="mt-5 grid gap-4 md:grid-cols-2">
          <Card className="p-5 sm:p-6"><CardHeader className="p-0"><CardTitle>دفتر تمرین و پروژه‌ها</CardTitle><CardDescription>تمرین‌های ضروری، تکمیلی و اختیاری؛ همراه با پروژه‌های عملی برای تبدیل یادگیری به خروجی.</CardDescription></CardHeader></Card>
          <Card className="p-5 sm:p-6"><CardHeader className="p-0"><CardTitle>پرونده کسب‌وکار پیوسته</CardTitle><CardDescription>یک نمونه آموزشی که در طول شانزده فصل دنبال می‌شود و ارتباط تصمیم‌ها را در عمل نشان می‌دهد.</CardDescription></CardHeader></Card>
        </div>
      </section>

      <section id="about" className="mx-auto max-w-6xl px-4 pb-16 sm:px-6 sm:pb-20">
        <div className="rounded-2xl border border-border bg-card px-5 py-7 sm:px-8 sm:py-9">
          <p className="text-sm font-semibold text-primary">درباره این تلاش</p>
          <h2 className="mt-2 text-xl font-bold sm:text-2xl">دانش، امتیاز انحصاری نیست.</h2>
          <p className="mt-3 max-w-3xl text-sm leading-8 text-muted-foreground">این مجموعه با این باور شکل گرفته که دسترسی به یادگیری باکیفیت باید تا حد امکان ساده و همگانی باشد. محتوای اصلی رایگان است و برای استفاده آموزشی و شخصی در دسترس قرار می‌گیرد.</p>
          <div className="mt-5 flex flex-wrap gap-3">
            <Button asChild variant="outline"><Link href="/memorial/">خواندن یادداشت یادبود</Link></Button>
            <a href="https://github.com/freenetman/entrepreneurship" className="inline-flex min-h-11 items-center rounded-lg px-4 text-sm text-muted-foreground underline-offset-4 hover:text-foreground hover:underline" rel="noreferrer">مشاهده مخزن پروژه</a>
          </div>
        </div>
      </section>
    </>
  );
}
