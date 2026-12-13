'use client';

import { useRef, useState } from 'react';
import { buildHamrahPrompt, type HamrahMode, type HamrahProvider } from '@/lib/hamrah-prompts';

export function HamrahPrompts() {
  const [mode, setMode] = useState<HamrahMode>('personal');
  const [provider, setProvider] = useState<HamrahProvider>('chatgpt');
  const [message, setMessage] = useState('');
  const input = useRef<HTMLTextAreaElement>(null);
  const prompt = buildHamrahPrompt(mode, provider);
  const resource = '/downloads/hamrah-resources/' + mode;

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
    <summary>پرامپت شروع بدون نصب | ChatGPT و Claude</summary>
    <div className="hamrah-prompt-content">
      <p>نوع همراه و دستیار را انتخاب کنید. متن را کپی کنید، گفت‌وگوی تازه باز کنید و آن را بفرستید. دستیار در صورت دسترسی می‌تواند منابع عمومی دوره را مستقیم بخواند؛ در غیر این صورت فقط فایل لازم را اضافه کنید. ارسال خودکار یا اتصال به حساب شما انجام نمی‌شود.</p>
      <div className="hamrah-prompt-options">
        <label>نوع همراه<select value={mode} onChange={event => { setMode(event.target.value as HamrahMode); setMessage(''); }}>
          <option value="personal">همراه شخصی</option><option value="advanced">همراه پیشرفته</option>
        </select></label>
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
        <a href="https://github.com/freenetman/entrepreneurship/tree/main/companion" target="_blank" rel="noopener noreferrer">منابع پروژه در گیت‌هاب</a>
      </div>
      <small>اگر ابزار دستیار محدود است، کپی متن یا بارگذاری فایل مرتبط کافی است. فایل‌های مستقیم برای دریافت به اینترنت نیاز دارند؛ متن پرامپت در صفحه‌ی آماده‌شده‌ی آفلاین نیز دیده می‌شود.</small>
    </div>
  </details>;
}
