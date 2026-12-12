'use client';

import { useRef, type ChangeEvent } from 'react';
import { Button } from '@/components/ui';

export function LearningDataCard() {
  const fileInput = useRef<HTMLInputElement>(null);

  async function exportBackup() {
    try {
      const { exportAllData } = await import('@/lib/db');
      const json = await exportAllData();
      const url = URL.createObjectURL(new Blob([json], { type: 'application/json' }));
      const link = document.createElement('a');
      link.href = url;
      link.download = `learning-progress-${new Date().toISOString().slice(0, 10)}.json`;
      link.click();
      URL.revokeObjectURL(url);
    } catch {
      alert('دریافت نسخه‌ی پشتیبان انجام نشد. دوباره تلاش کنید.');
    }
  }

  async function importBackup(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const { importData } = await import('@/lib/db');
      await importData(text);
      window.location.reload();
    } catch {
      alert('فایل نامعتبر است یا نسخه‌ی ناسازگار دارد.');
    }
  }

  async function clearLearningData() {
    if (!confirm('آیا مطمئن هستید؟ تمام پیشرفت‌ها و پاسخ‌های برگه‌ها پاک خواهند شد.')) return;
    try {
      const { clearAllData } = await import('@/lib/db');
      await clearAllData();
      window.location.reload();
    } catch {
      alert('خطا در پاک کردن داده‌ها.');
    }
  }

  return (
    <section id="data-management" aria-labelledby="data-management-title" className="min-w-0 scroll-mt-24 rounded-xl border border-border bg-card p-5">
      <h2 id="data-management-title" className="text-base leading-7 font-bold text-foreground">مدیریت داده‌ها</h2>
      <p className="mt-2 leading-8 text-muted-foreground">پیشرفت و پاسخ‌ها در همین مرورگر ذخیره می‌شوند؛ برای انتقال یا نگهداری آن‌ها نسخه‌ی پشتیبان بگیرید.</p>
      <details className="mt-2 text-sm leading-7 text-muted-foreground">
        <summary className="cursor-pointer">راهنمای نسخه‌ی پشتیبان</summary>
        <p>فایل JSON را بدون تغییر در مرورگر مقصد وارد کنید. داده‌ها به‌طور خودکار با همراه شخصی یا سرویس هوش مصنوعی همگام نمی‌شوند.</p>
      </details>
      <div className="mt-4 flex flex-wrap gap-2">
        <Button variant="outline" onClick={exportBackup}>دریافت نسخه‌ی پشتیبان</Button>
        <Button variant="outline" onClick={() => fileInput.current?.click()}>بازیابی از فایل پشتیبان</Button>
        <input ref={fileInput} type="file" accept=".json" onChange={importBackup} hidden />
        <Button variant="outline" className="border-red-200 text-red-600 hover:bg-red-50 dark:border-red-800 dark:text-red-400 dark:hover:bg-red-950/30" onClick={clearLearningData}>پاک کردن همه‌ی داده‌ها</Button>
      </div>
    </section>
  );
}
