'use client';

import { useState } from 'react';
import { advancedOffer, advancedPackageLine, advancedRequestAddress, advancedRequestHref, advancedRequestLabel, advancedRequestText } from '@/lib/hamrah-advanced';

export function HamrahAdvancedRequest() {
  const [copyStatus, setCopyStatus] = useState('');

  async function copyEmail() {
    try {
      await navigator.clipboard.writeText(advancedRequestText);
      setCopyStatus('نشانی، موضوع و متن ایمیل کپی شد.');
    } catch {
      setCopyStatus('متن زیر را انتخاب و دستی کپی کنید.');
    }
  }

  return <>
    <p>{advancedOffer.intro}</p>
    <ul className="hamrah-feature-preview" aria-label="قابلیت‌های شاخص همراه پیشرفته">
      {advancedOffer.features.slice(0, 3).map(feature => <li key={feature.title}>{feature.title}</li>)}
    </ul>
    <a className="hamrah-download" href={advancedRequestHref} data-hamrah-request="advanced">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false"><rect x="3" y="5" width="18" height="14" rx="2" /><path d="m3 7 9 6 9-6" /></svg>
      {advancedRequestLabel}
    </a>
    <p className="hamrah-request-note">با یک سلام آشنا شویم! بسته و راهنمای شروع را در پاسخ ایمیل دریافت می‌کنید.</p>
    <details className="hamrah-disclosure">
      <summary>داخل بسته چیست؟</summary>
      <div className="hamrah-advanced-content">
        <p>{advancedPackageLine}؛ شامل همه‌ی محتوای همراه شخصی و ابزارهای زیر:</p>
        <ul className="hamrah-feature-list">
          {advancedOffer.features.map(feature => <li key={feature.title}><strong>{feature.title}</strong><span>{feature.description}</span></li>)}
        </ul>
        <p>پژوهش، اجرای کد و ساخت فایل به امکانات واقعی دستیار بستگی دارد. راهنمای شروع با ChatGPT و Claude داخل بسته است.</p>
      </div>
    </details>
    <details className="hamrah-disclosure">
      <summary>ایمیل چطور ارسال می‌شود؟</summary>
      <div className="hamrah-advanced-content">
        <p>دکمه، برنامه‌ی ایمیل شما را با متن آماده باز می‌کند؛ خودتان می‌توانید متن را ویرایش و ارسال کنید. اگر برنامه باز نشد، متن را کپی کنید و به <span dir="ltr" className="hamrah-request-address">{advancedRequestAddress}</span> بفرستید.</p>
        <p>معرفی کوتاه اختیاری است؛ اطلاعات حساس، نام مشتری یا جزئیات محرمانه لازم نیست. ایمیل برای پاسخ و شروع گفت‌وگوست، نه عضویت در خبرنامه.</p>
        <button type="button" className="hamrah-copy-email" onClick={copyEmail}>کپی موضوع و متن ایمیل</button>
        <p className="hamrah-prompt-status" aria-live="polite">{copyStatus}</p>
        <pre className="hamrah-email-preview" dir="auto">{advancedRequestText}</pre>
      </div>
    </details>
  </>;
}
