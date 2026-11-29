'use client';

import { trapDialogTab } from '@/lib/dialog-focus';

import { useEffect, useId, useRef, useState } from 'react';
import { createPortal } from 'react-dom';

export const ENTREPRENEURSHIP_DIAGRAM = '/content-images/a8475b2e35dfc7bf2207b7c0a4e6b9c45295331879b2ad32de3edeb2e7d8c36c.png';

function DiagramSymbol({ type }: { type: string }) {
  const paths: Record<string, React.ReactNode> = {
    opportunity: <><circle cx="10.5" cy="10.5" r="6.5" /><path d="m16 16 4 4M8 10.5h5M10.5 8v5" /></>,
    value: <><path d="m12 3 3 6 6 3-6 3-3 6-3-6-6-3 6-3Z" /><path d="m18 3 1 2 2 1" /></>,
    action: <><path d="m13 3-9 11h7l-1 7 10-12h-8l1-6Z" /></>,
    uncertainty: <><path d="M8.5 8a3.5 3.5 0 1 1 6 2.5C13 12 12 12 12 15" /><path d="M12 19h.01" /><circle cx="12" cy="12" r="10" /></>,
  };
  return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{paths[type]}</svg>;
}

function ImageDialog({ src, alt, onDismiss }: { src: string; alt: string; onDismiss: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const id = useId();
  useEffect(() => { dialog.current?.showModal(); }, []);
  return createPortal(<dialog ref={dialog} onKeyDown={trapDialogTab} className="figure-dialog" aria-labelledby={id} onCancel={(event) => { event.preventDefault(); onDismiss(); }} onClose={onDismiss} onClick={(event) => { if (event.target === event.currentTarget) onDismiss(); }}><div className="figure-dialog-panel"><header className="source-dialog-header"><h2 id={id}>{alt}</h2><button type="button" autoFocus onClick={onDismiss} className="source-close" aria-label="بستن تصویر"><svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" /></svg></button></header><p className="figure-hint">برای دیدن جزئیات تصویر، در محدوده زیر پیمایش کنید.</p><div className="figure-zoom-region" tabIndex={0} role="region" aria-label="تصویر در اندازه اصلی"><img src={src} alt={alt} /></div></div></dialog>, document.body);
}

export function FigureZoom({ src, alt, label = 'بزرگ‌نمایی تصویر' }: { src: string; alt: string; label?: string }) {
  const [open, setOpen] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);
  const dismiss = () => { setOpen(false); requestAnimationFrame(() => trigger.current?.focus()); };
  return <><button ref={trigger} type="button" className="figure-zoom" aria-haspopup="dialog" onClick={() => setOpen(true)}><svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M8 3H3v5m13-5h5v5M3 16v5h5m13-5v5h-5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" /></svg>{label}</button>{open && <ImageDialog src={src} alt={alt} onDismiss={dismiss} />}</>;
}

/** Native text replaces the shrunken raster labels; these are the exact four prompts in the source. */
export function LearningDiagram({ caption = 'چهار عنصر یک فعالیت کارآفرینانه' }: { caption?: string }) {
  const elements = [
    { type: 'opportunity', title: 'فرصت یا مسئله', question: 'چه چیزی می‌تواند بهتر شود؟' },
    { type: 'value', title: 'خلق ارزش', question: 'برای چه کسی و چگونه؟' },
    { type: 'action', title: 'اقدام و بسیج منابع', question: 'چه کاری واقعاً انجام می‌شود؟' },
    { type: 'uncertainty', title: 'عدم‌قطعیت', question: 'چه چیزی هنوز روشن نیست؟' },
  ];
  return <figure className="learning-framework" aria-label={caption}>
    <div className="framework-center"><span className="framework-tag">چهار عنصر در کنار هم</span><strong>کارآفرینی</strong><p>ترکیب هم‌زمان چهار عنصر</p></div>
    <dl className="framework-elements">{elements.map((element) => <div key={element.type} className={`framework-element framework-${element.type}`}><dt><span className="framework-icon"><DiagramSymbol type={element.type} /></span>{element.title}</dt><dd>{element.question}</dd></div>)}</dl>
    <figcaption><span>{caption.replace(/^نمودار\s+[۰-۹0-9]+\s*[—–:.-]\s*/, '')}</span><FigureZoom src={ENTREPRENEURSHIP_DIAGRAM} alt="چهار عنصر یک فعالیت کارآفرینانه" label="دیدن تصویر اصلی" /></figcaption>
  </figure>;
}
