'use client';

import Link from 'next/link';
import { useCallback, useEffect, useRef, useState } from 'react';
import { trapDialogTab } from '@/lib/dialog-focus';

const hiddenKey = 'entrepreneurship:learning-data-notice:hidden:v1';
const seenKey = 'entrepreneurship:learning-data-notice:seen:v1';

export function LearningDataNotice() {
  const dialog = useRef<HTMLDialogElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const acknowledge = useRef<HTMLButtonElement>(null);
  const returnFocus = useRef<HTMLElement | null>(null);
  const needsFocusRestore = useRef(false);
  const [dontShow, setDontShow] = useState(false);

  const open = useCallback((source?: HTMLElement | null) => {
    const modal = dialog.current;
    if (!modal || modal.open) return;
    const active = source ?? document.activeElement;
    returnFocus.current = active instanceof HTMLElement && active !== document.body &&
      active.isConnected && !modal.contains(active) ? active : null;
    needsFocusRestore.current = true;
    modal.showModal();
    acknowledge.current?.focus({ preventScroll: true });
  }, []);

  const restoreFocus = useCallback(() => {
    const modal = dialog.current;
    // A native close event is queued; it must not move focus a second time or
    // pull it out of a notice that has since been opened again.
    if (!needsFocusRestore.current || modal?.open) return;
    const candidates = [returnFocus.current, document.querySelector<HTMLElement>('.learning-resume-link'), trigger.current];
    for (const target of candidates) {
      if (!target?.isConnected || modal?.contains(target) || target.closest('[inert]') ||
        target.matches(':disabled') || target.getClientRects().length === 0) continue;
      target.focus({ preventScroll: true });
      if (document.activeElement === target) break;
    }
    needsFocusRestore.current = false;
  }, []);

  useEffect(() => {
    let hidden = false;
    let seen = false;
    try { hidden = localStorage.getItem(hiddenKey) === '1'; } catch { /* The notice still works without preferences. */ }
    try { seen = sessionStorage.getItem(seenKey) === '1'; } catch { /* A dismissal still closes this mounted dialog. */ }
    setDontShow(hidden);
    if (!hidden && !seen) open();
  }, [open]);

  function dismiss(acknowledged: boolean) {
    if (acknowledged) {
      try {
        if (dontShow) localStorage.setItem(hiddenKey, '1');
        else localStorage.removeItem(hiddenKey);
      } catch { /* Dismissal is available even when persistence is not. */ }
    }
    try { sessionStorage.setItem(seenKey, '1'); } catch { /* Dismissal is available without storage. */ }
    dialog.current?.close();
    restoreFocus();
  }

  return (
    <>
      <div id="app-and-data" className="learning-data-links">
        <button ref={trigger} type="button" onClick={() => open(trigger.current)} aria-haspopup="dialog" aria-controls="learning-data-notice">درباره‌ی ذخیره‌ی پیشرفت</button>
        <Link href="/hamrah#data-management">نصب و مدیریت داده‌ها</Link>
      </div>
      <dialog ref={dialog} id="learning-data-notice" className="learning-data-dialog" aria-labelledby="learning-data-title" aria-describedby="learning-data-description"
        onKeyDown={trapDialogTab}
        onCancel={event => { event.preventDefault(); dismiss(false); }}
        onClose={restoreFocus}>
        <div className="learning-data-dialog-heading">
          <h2 id="learning-data-title">درباره‌ی ذخیره‌ی پیشرفت</h2>
          <button type="button" aria-label="بستن پیام" onClick={() => dismiss(false)}>×</button>
        </div>
        <div id="learning-data-description">
          <p>پیشرفت مطالعه و پاسخ تمرین‌ها فقط روی همین مرورگر و دستگاه ذخیره می‌شوند.</p>
          <p>برای نگه‌داشتن آن‌ها یا انتقال به دستگاه دیگر، از داده‌ها نسخه‌ی پشتیبان بگیرید.</p>
        </div>
        <Link href="/hamrah#data-management" className="learning-data-help">راهنمای نگه‌داری و انتقال داده‌ها</Link>
        <label className="learning-data-choice"><input type="checkbox" checked={dontShow} onChange={event => setDontShow(event.target.checked)} />دیگر نمایش نده</label>
        <button ref={acknowledge} type="button" className="learning-action learning-action-primary" onClick={() => dismiss(true)}>متوجه شدم</button>
      </dialog>
    </>
  );
}
