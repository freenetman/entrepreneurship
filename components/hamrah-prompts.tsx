'use client';

import { useRef, useState } from 'react';
import Link from 'next/link';
import { buildHamrahPrompt, type HamrahProvider } from '@/lib/hamrah-prompts';
import { advancedRequestPath } from '@/lib/hamrah-advanced';

export function HamrahPromptLink() {
  return (
    <Link href="#prompts" className="hamrah-secondary-link" aria-controls="prompts" onClick={event => {
      if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const panel = document.getElementById('prompts');
      if (panel instanceof HTMLDetailsElement) panel.open = true;
    }}>
      پرامپت شروع بدون نصب | ChatGPT و Claude
    </Link>
  );
}

export function HamrahPrompts() {
  const [provider, setProvider] = useState<HamrahProvider>('chatgpt');
  const [message, setMessage] = useState('');
  const input = useRef<HTMLTextAreaElement>(null);
  const prompt = buildHamrahPrompt('personal', provider);
  const resource = '/downloads/hamrah-resources/personal';

  async function copyPrompt() {
    try {
      if (!navigator.clipboard?.writeText) throw new Error('clipboard unavailable');
      await navigator.clipboard.writeText(prompt);
      setMessage('پرامپت کپی شد.');
    } catch {
      input.current?.focus({ preventScroll: true });
      input.current?.select();
      setMessage('متن انتخاب شد؛ آن را با گزینه‌ی کپی دستگاهتان بردارید.');
    }
  }

  return <details id="prompts" className="hamrah-disclosure hamrah-prompt-panel">
    <summary>پرامپت شروع همراه شخصی | ChatGPT و Claude</summary>
    <div className="hamrah-prompt-content">
      <p>برای همراه شخصی، دستیار را انتخاب کنید، متن را کپی کنید و در گفت‌وگوی تازه بفرستید. دستیار در صورت دسترسی می‌تواند منابع عمومی دوره را مستقیم بخواند؛ در غیر این صورت فقط فایل لازم را اضافه کنید. ارسال خودکار یا اتصال به حساب شما انجام نمی‌شود.</p>
      <div className="hamrah-prompt-options">
        <label>دستیار<select value={provider} onChange={event => { setProvider(event.target.value as HamrahProvider); setMessage(''); }}>
          <option value="chatgpt">ChatGPT</option><option value="claude">Claude</option>
        </select></label>
      </div>
      <label htmlFor="hamrah-prompt-text">متن آماده‌ی شروع</label>
      <textarea id="hamrah-prompt-text" ref={input} value={prompt} readOnly rows={7} dir="auto" spellCheck={false} />
      <div className="hamrah-prompt-actions">
        <button type="button" className="hamrah-download" onClick={copyPrompt}>کپی پرامپت</button>
        <a className="hamrah-secondary-link" href={provider === 'chatgpt' ? 'https://chatgpt.com/' : 'https://claude.ai/new'} target="_blank" rel="noopener noreferrer">باز کردن {provider === 'chatgpt' ? 'ChatGPT' : 'Claude'} (زبانه جدید)</a>
      </div>
      <p aria-live="polite" className="hamrah-prompt-status">{message}</p>
      <div className="hamrah-prompt-resources">
        <a href={resource + '/index.md'} target="_blank" rel="noopener noreferrer">فهرست فایل‌های عمومی (آنلاین)</a>
        <a href={resource + '/SKILL.md'} download>دریافت دستورالعمل همراه</a>
        <Link href={advancedRequestPath}>درخواست همراه پیشرفته و راهنمای شروع آن</Link>
      </div>
      <small>اگر ابزار دستیار محدود است، کپی متن یا بارگذاری فایل مرتبط کافی است. فایل‌های مستقیم برای دریافت به اینترنت نیاز دارند؛ متن پرامپت در صفحه‌ی آماده‌شده‌ی آفلاین نیز دیده می‌شود.</small>
    </div>
  </details>;
}
