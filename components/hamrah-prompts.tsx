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

// Brand icon outlines from https://github.com/tabler/tabler-icons (MIT).
/*
MIT License

Copyright (c) 2020-2026 Paweł Kuna

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
*/
function ProviderIcon({ provider }: { provider: HamrahProvider }) {
  const paths = provider === 'chatgpt' ? ["M11.217 19.384a3.501 3.501 0 0 0 6.783 -1.217v-5.167l-6 -3.35","M5.214 15.014a3.501 3.501 0 0 0 4.446 5.266l4.34 -2.534v-6.946","M6 7.63c-1.391 -.236 -2.787 .395 -3.534 1.689a3.474 3.474 0 0 0 1.271 4.745l4.263 2.514l6 -3.348","M12.783 4.616a3.501 3.501 0 0 0 -6.783 1.217v5.067l6 3.45","M18.786 8.986a3.501 3.501 0 0 0 -4.446 -5.266l-4.34 2.534v6.946","M18 16.302c1.391 .236 2.787 -.395 3.534 -1.689a3.474 3.474 0 0 0 -1.271 -4.745l-4.308 -2.514l-5.955 3.42"] : ["M12 12h-8.84","M12 12l-7.48 -4.86","M12 12l-3.95 -8.09","M12 12l1.48 -8.41","M12 12l5.85 -6.72","M12 12l8.69 -1.22","M12 12l8.68 2.33","M12 12l6.89 5.79","M12 12l4.12 7.76","M12 12l-.47 8.93","M12 12l-4.96 7.36","M12 12l-7 4.72"];
  return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
    {paths.map(path => <path key={path} d={path} />)}
  </svg>;
}

function CopyIcon() {
  return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
    <rect x="8" y="8" width="12" height="12" rx="2" />
    <path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2" />
  </svg>;
}

export function HamrahPrompts() {
  const [provider, setProvider] = useState<HamrahProvider>('chatgpt');
  const [message, setMessage] = useState('');
  const input = useRef<HTMLTextAreaElement>(null);
  const preview = useRef<HTMLDetailsElement>(null);
  const prompt = buildHamrahPrompt('personal', provider);
  const providerName = provider === 'chatgpt' ? 'ChatGPT' : 'Claude';

  async function copyPrompt() {
    try {
      if (!navigator.clipboard?.writeText) throw new Error('clipboard unavailable');
      await navigator.clipboard.writeText(prompt);
      setMessage('متن کپی شد.');
    } catch {
      if (preview.current) preview.current.open = true;
      input.current?.focus();
      input.current?.select();
      setMessage('متن انتخاب شد؛ آن را با گزینه‌ی کپی دستگاهتان بردارید.');
    }
  }

  return <details id="prompts" className="hamrah-disclosure hamrah-prompt-panel">
    <summary>پرامپت شروع همراه شخصی | ChatGPT و Claude</summary>
    <div className="hamrah-prompt-content">
      <p>دستیار را انتخاب کنید، متن را کپی کنید و در یک گفت‌وگوی تازه بفرستید.</p>
      <div className="hamrah-prompt-toolbar">
        <div className="hamrah-provider-choice" role="group" aria-label="دستیار" dir="ltr">
          {(['chatgpt', 'claude'] as const).map(option => (
            <button key={option} type="button" aria-pressed={provider === option} onClick={() => { setProvider(option); setMessage(''); }}>
              {option === 'chatgpt' ? 'ChatGPT' : 'Claude'}
            </button>
          ))}
        </div>
        <div className="hamrah-prompt-actions">
          <button type="button" className="hamrah-download" onClick={copyPrompt}><CopyIcon />کپی</button>
          <a className="hamrah-download hamrah-download-outline" href={provider === 'chatgpt' ? 'https://chatgpt.com/' : 'https://claude.ai/new'} target="_blank" rel="noopener noreferrer" title="در زبانه‌ی جدید باز می‌شود"><ProviderIcon provider={provider} />باز کردن {providerName}</a>
        </div>
      </div>
      <p aria-live="polite" className="hamrah-prompt-status">{message}</p>
      <details ref={preview} className="hamrah-prompt-preview">
        <summary>مشاهده‌ی متن</summary>
        <label className="sr-only" htmlFor="hamrah-prompt-text">متن آماده‌ی شروع</label>
        <textarea id="hamrah-prompt-text" ref={input} value={prompt} readOnly rows={3} dir="auto" spellCheck={false} />
        <small>اگر دستیار به منابع آنلاین دسترسی نداشت، فقط فایل موردنیاز را اضافه کنید. اتصال به حساب یا ارسال خودکار انجام نمی‌شود.</small>
      </details>
      <Link className="hamrah-secondary-link hamrah-prompt-advanced-link" href={advancedRequestPath}>درخواست همراه پیشرفته</Link>
    </div>
  </details>;
}
