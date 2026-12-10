'use client';

import { trapDialogTab } from '@/lib/dialog-focus';

import Link from 'next/link';
import { Fragment, useEffect, useId, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import type { Reference } from '@/lib/types';
import catalog from '@/content/references.json';
import { isSafeSourceUrl, parseLearningText, referenceCitationText, resolveSourceReferences } from '@/lib/content-presentation';

export const defaultReferences = catalog as Reference[];

export function SourcesList({ references }: { references: Reference[] }) {
  return <ul className="source-list">
    {references.map((reference) => (
      <li key={reference.id} data-reference-id={reference.id}>
        <p className="source-title" dir="auto">{reference.title}</p>
        {reference.author && <p className="source-citation" dir="auto">{referenceCitationText(reference, defaultReferences)}</p>}
        {reference.year && <p className="source-year">{reference.year.toLocaleString('fa-IR', { useGrouping: false })}</p>}
        {isSafeSourceUrl(reference.url) && <a href={reference.url} target="_blank" rel="noopener noreferrer" className="source-link">مشاهده منبع <span className="sr-only">{reference.title} (در زبانه جدید)</span><svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M14 4h6v6M20 4l-9 9M10 4H5a1 1 0 0 0-1 1v14a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" /></svg></a>}
      </li>
    ))}
  </ul>;
}

function SourcesDialog({ ids, references, onDismiss }: { ids: string[]; references: Reference[]; onDismiss: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const headingId = useId();
  const resolved = resolveSourceReferences(ids, references);
  useEffect(() => { dialog.current?.showModal(); }, []);
  return createPortal(
    <dialog ref={dialog} onKeyDown={trapDialogTab} className="source-dialog" aria-labelledby={headingId} onCancel={(event) => { event.preventDefault(); onDismiss(); }} onClose={onDismiss} onClick={(event) => { if (event.target === event.currentTarget) onDismiss(); }}>
      <div className="source-dialog-panel">
        <header className="source-dialog-header"><div><p className="source-eyebrow">برای مطالعه بیشتر</p><h2 id={headingId}>منابع این مطلب</h2></div><button type="button" autoFocus className="source-close" aria-label="بستن منابع" onClick={onDismiss}><svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" /></svg></button></header>
        <div className="source-dialog-body">
          <SourcesList references={resolved.references} />
          {resolved.unresolvedIds.length > 0 && <p className="source-unavailable" role="status">مشخصات {resolved.unresolvedIds.length.toLocaleString('fa-IR')} منبع هنوز در فهرست دوره موجود نیست.</p>}
        </div>
      </div>
    </dialog>, document.body,
  );
}

/** The source identity is retained as data, while the visible reading flow uses human labels. */
export function ReferenceText({ text, references = defaultReferences, chapterId: _chapterId }: { text: string; references?: Reference[]; chapterId?: number }) {
  const [openIds, setOpenIds] = useState<string[] | null>(null);
  const trigger = useRef<HTMLButtonElement | null>(null);
  const parts = parseLearningText(text);
  const dismiss = () => { setOpenIds(null); requestAnimationFrame(() => trigger.current?.focus()); };
  return <>
    {parts.map((part, index) => {
      if (part.type === 'text') return <Fragment key={index}>{part.text}</Fragment>;
      if (part.type === 'learning-link') return <Link className="learning-inline-link" href={part.href} key={index}>{part.text}</Link>;
      return <button key={index} type="button" className="source-trigger" aria-label={`مشاهده ${part.ids.length.toLocaleString('fa-IR')} منبع این مطلب`} aria-haspopup="dialog" data-source-ids={part.ids.join(',')} onClick={(event) => { trigger.current = event.currentTarget; setOpenIds(part.ids); }}><svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M12 6c-3-2-6-2-9-1v14c3-1 6-1 9 1 3-2 6-2 9-1V5c-3-1-6-1-9 1Zm0 0v14" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" /></svg><span>منبع</span><span className="source-count">{part.ids.length.toLocaleString('fa-IR')}</span></button>;
    })}
    {openIds && <SourcesDialog ids={openIds} references={references} onDismiss={dismiss} />}
  </>;
}
