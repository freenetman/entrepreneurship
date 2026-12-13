'use client';

import { trapDialogTab } from '@/lib/dialog-focus';

import Link from 'next/link';
import { useCallback, useEffect, useRef, useState } from 'react';
import type { Reference, Section } from '@/lib/types';
import { buildReadingUnits, decodeAnchor, findReadingUnit, isAnswerTitle, readableTitle, readingKindLabels, sectionKind, toPersianNumber } from '@/lib/reading-units';
import { ContentRenderer } from './content-renderer';
import { ReferenceText } from './reference-text';
import { plainText } from '@/lib/content-presentation';
import { saveReadingLocation } from '@/lib/reading-location';
import './reader.css';

interface Props {
  chapterId: number;
  sections: Section[];
  readMinutes: number;
  references: Reference[];
  nextChapterSlug?: string;
}

export function ChapterReader({ chapterId, sections, readMinutes, references, nextChapterSlug }: Props) {
  const [units] = useState(() => buildReadingUnits(sections));
  const [active, setActive] = useState(0);
  const [showAll, setShowAll] = useState(false);
  const [completed, setCompleted] = useState<string[]>([]);
  const [storageNotice, setStorageNotice] = useState('');
  const [saving, setSaving] = useState(false);
  const [ready, setReady] = useState(false);
  const [locationTick, setLocationTick] = useState(0);
  const outline = useRef<HTMLDialogElement>(null);
  const outlineButton = useRef<HTMLButtonElement>(null);
  const restoreOutlineFocus = useRef(true);
  const pendingAnchor = useRef<string | null>(null);
  const locationRevision = useRef(0);
  const lastLocationKey = `learning-location:${chapterId}`;
  const unit = units[active];

  const saveLocation = useCallback((anchor: string) => {
    saveReadingLocation(chapterId, anchor);
  }, [chapterId]);

  const syncLocation = useCallback(() => {
    locationRevision.current++;
    setLocationTick(value => value + 1);
    const hash = decodeAnchor(window.location.hash);
    const index = findReadingUnit(units, hash);
    setShowAll(new URLSearchParams(window.location.search).get('view') === 'all');
    if (index >= 0) {
      setActive(index);
      pendingAnchor.current = hash;
      saveLocation(hash);
    } else if (!hash) {
      setActive(0);
      pendingAnchor.current = null;
      if (units[0]) saveLocation(units[0].id);
    }
  }, [units, saveLocation]);

  useEffect(() => {
    let live = true;
    // An explicit search/deep link always wins over the saved reading location.
    if (!window.location.hash) {
      try {
        const saved = localStorage.getItem(lastLocationKey);
        if (saved && findReadingUnit(units, saved) >= 0) {
          const url = new URL(window.location.href);
          url.hash = saved;
          window.history.replaceState(null, '', url);
        }
      } catch { /* Storage is optional. */ }
    }
    syncLocation();
    const initialRevision = locationRevision.current;
    setReady(true);
    import('@/lib/db').then(async ({ getAllReadingProgress }) => {
      const progress = (await getAllReadingProgress()).find(item => item.chapterId === chapterId);
      if (live && progress) {
        setCompleted(progress.visitedSectionIds);
        if (!window.location.hash && locationRevision.current === initialRevision && findReadingUnit(units, progress.lastSectionId) >= 0) {
          const url = new URL(window.location.href);
          url.hash = progress.lastSectionId;
          window.history.replaceState(null, '', url);
          syncLocation();
        }
      }
    }).catch(() => {
      if (live) setStorageNotice('ذخیره روی این مرورگر در دسترس نیست؛ مطالعه و جابه‌جایی همچنان ممکن است.');
    });
    window.addEventListener('hashchange', syncLocation);
    window.addEventListener('popstate', syncLocation);
    return () => { live = false; window.removeEventListener('hashchange', syncLocation); window.removeEventListener('popstate', syncLocation); };
  }, [chapterId, lastLocationKey, units, syncLocation]);

  // Also runs after a browser Back action or a deep link to a previously hidden section.
  useEffect(() => {
    const anchor = pendingAnchor.current;
    if (!ready || !anchor) return;
    const frame = requestAnimationFrame(() => {
      const target = document.getElementById(anchor);
      if (!target) return;
      let parent: HTMLElement | null = target;
      while (parent) {
        if (parent instanceof HTMLDetailsElement) parent.open = true;
        parent = parent.parentElement;
      }
      target.scrollIntoView({ block: 'start', behavior: 'instant' });
      target.focus({ preventScroll: true });
      pendingAnchor.current = null;
    });
    return () => cancelAnimationFrame(frame);
  }, [active, showAll, ready, locationTick]);

  useEffect(() => {
    let previouslyClosed: HTMLDetailsElement[] = [];
    function beforePrint() {
      previouslyClosed = Array.from(document.querySelectorAll<HTMLDetailsElement>('.reader-article details:not([open])'));
      previouslyClosed.forEach(detail => { detail.open = true; });
    }
    function afterPrint() { previouslyClosed.forEach(detail => { detail.open = false; }); previouslyClosed = []; }
    window.addEventListener('beforeprint', beforePrint);
    window.addEventListener('afterprint', afterPrint);
    return () => { window.removeEventListener('beforeprint', beforePrint); window.removeEventListener('afterprint', afterPrint); };
  }, []);

  // Let the App Router copy its own internal history state; supplying that
  // state ourselves bypasses its native History API integration.
  function navigate(index: number, anchor = units[index]?.id) {
    if (!anchor || index < 0 || index >= units.length) return;
    const url = new URL(window.location.href);
    url.hash = anchor;
    if (url.href !== window.location.href) window.history.pushState(null, '', url);
    locationRevision.current++;
    setLocationTick(value => value + 1);
    pendingAnchor.current = anchor;
    setActive(index);
    saveLocation(anchor);
    if (outline.current?.open) { restoreOutlineFocus.current = false; outline.current.close(); }
  }

  function changeMode() {
    locationRevision.current++;
    const next = !showAll;
    const url = new URL(window.location.href);
    if (next) url.searchParams.set('view', 'all'); else url.searchParams.delete('view');
    url.hash = unit.id;
    window.history.pushState(null, '', url);
    setShowAll(next);
    pendingAnchor.current = unit.id;
  }

  async function markRead() {
    if (saving) return;
    const selected = unit;
    const selectedSections = showAll ? sections : selected.sections;
    const selectedAll = showAll;
    const selectedIndex = active;
    const revision = locationRevision.current;
    setSaving(true);
    try {
      const { updateReadingProgress } = await import('@/lib/db');
      // Sequential writes preserve the existing version-1 backup and progress contract.
      for (const section of selectedSections) await updateReadingProgress(chapterId, section.id, sections.length);
      setCompleted(previous => [...new Set([...previous, ...selectedSections.map(section => section.id)])]);
      setStorageNotice('');
      if (!selectedAll && locationRevision.current === revision && selectedIndex < units.length - 1) navigate(selectedIndex + 1);
    } catch {
      setStorageNotice('ثبت پیشرفت انجام نشد. می‌توانید با «بخش بعدی» مطالعه را ادامه دهید.');
    } finally { setSaving(false); }
  }

  const readUnits = units.filter(item => item.sections.every(section => completed.includes(section.id))).length;
  const currentComplete = (showAll ? sections : unit.sections).every(section => completed.includes(section.id));

  function lessonOutline(mobile = false) {
    return (
      <nav aria-label={mobile ? 'فهرست فصل در موبایل' : 'بخش‌های مطالعه'}>
        <p className="reader-outline-caption">مسیر این فصل</p>
        <ol className="reader-outline-list">
          {units.map((item, index) => {
            const done = item.sections.every(section => completed.includes(section.id));
            return <li key={item.id}>
              <a href={`#${item.id}`} className="reader-outline-link" aria-current={index === active ? 'step' : undefined}
                onClick={event => { if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return; event.preventDefault(); navigate(index); }}>
                <span className={`reader-step-number${done ? ' is-complete' : ''}`} aria-label={done ? 'خوانده‌شده' : undefined}>{done ? '✓' : toPersianNumber(index + 1)}</span>
                <span><span className="reader-outline-title">{plainText(item.title)}</span><span className="reader-outline-time">حدود {toPersianNumber(item.minutes)} دقیقه</span></span>
              </a>
              {index === active && item.sections.length > 1 && <ul className="reader-local-outline">
                {item.sections.map(section => <li key={section.id}><a href={`#${section.id}`} onClick={event => { if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return; event.preventDefault(); navigate(index, section.id); }}>{plainText(readableTitle(section.title))}</a></li>)}
              </ul>}
            </li>;
          })}
        </ol>
        <Link className="reader-outline-workbook" href={`/workbook?chapter=${chapterId}`}>تمرین‌های این فصل</Link>
      </nav>
    );
  }

  function renderSection(section: Section) {
    const content = <>
      <ContentRenderer blocks={section.content} references={references} chapterId={chapterId} />
      {section.subsections.map(sub => isAnswerTitle(sub.title)
        ? <details key={sub.id} id={sub.id} className="reader-answer" tabIndex={-1}>
          <summary>{plainText(sub.title)}<span>پس از پاسخ خودتان باز کنید</span></summary>
          <ContentRenderer blocks={sub.content} references={references} chapterId={chapterId} />
        </details>
        : <div key={sub.id} id={sub.id} className="reader-subsection" tabIndex={-1}>
          <h3><ReferenceText text={sub.title} references={references} /></h3><ContentRenderer blocks={sub.content} references={references} chapterId={chapterId} />
        </div>)}
    </>;
    if (isAnswerTitle(section.title)) return <details key={section.id} id={section.id} className="reader-answer" tabIndex={-1}>
      <summary>{plainText(section.title)}<span>پس از پاسخ خودتان باز کنید</span></summary>{content}
    </details>;
    return <section key={section.id} id={section.id} className={`reader-section reader-section--${sectionKind(section.title)}`} tabIndex={-1}>
      <h2><ReferenceText text={section.title} references={references} /></h2>{content}
      {sectionKind(section.title) === 'project' && <Link className="reader-project-link" href={`/workbook?chapter=${chapterId}`}>انجام پروژه با دفتر تمرین</Link>}
    </section>;
  }

  return <div className="chapter-reader" data-reading-ready={ready}>
    <div className="reader-toolbar">
      <button ref={outlineButton} type="button" className="reader-outline-toggle" onClick={() => outline.current?.showModal()} aria-haspopup="dialog">
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true"><path d="M9 6h12M9 12h12M9 18h12M3 6h1M3 12h1M3 18h1" /></svg>فهرست فصل
      </button>
      <div className="reader-position" aria-live="polite"><span>{showAll ? 'نمایش کامل فصل' : `بخش ${toPersianNumber(active + 1)} از ${toPersianNumber(units.length)}`}</span><span className="reader-position-title">{plainText(unit.title)}</span></div>
      <button type="button" className="reader-mode-toggle" aria-pressed={showAll} onClick={changeMode}>{showAll ? 'مطالعه بخش‌به‌بخش' : 'نمایش کل فصل'}</button>
      <div className="reader-progress-track" role="progressbar" aria-label="بخش‌های خوانده‌شده" aria-valuemin={0} aria-valuemax={units.length} aria-valuenow={readUnits}>
        <span style={{ width: `${(readUnits / units.length) * 100}%` }} />
      </div>
    </div>
    <div className="reader-layout">
      <aside className="reader-desktop-outline">{lessonOutline()}</aside>
      <div className="reader-content-column">
        <div className={`reader-unit-heading reader-unit-heading--${unit.kind}`}>
          <div><span>{readingKindLabels[unit.kind]}</span><p>{showAll ? 'همه‌ی بخش‌های فصل در یک صفحه' : plainText(unit.title)}</p></div>
          <span className="reader-unit-duration">{toPersianNumber(showAll ? readMinutes : unit.minutes)} دقیقه</span>
        </div>
        <article className="reader-article" aria-label="متن آموزشی فصل" onClickCapture={event => {
          if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.defaultPrevented) return;
          const target = (event.target as HTMLElement).closest('a');
          if (!target || target.target === '_blank' || target.hasAttribute('download') || target.origin !== window.location.origin || target.pathname !== window.location.pathname || !target.hash) return;
          const anchor = decodeAnchor(target.hash), index = findReadingUnit(units, anchor);
          if (index >= 0) { event.preventDefault(); navigate(index, anchor); }
        }}>
          {/* The complete lesson remains readable until the interactive reader is ready. */}
          {units.map((item, index) => <div key={item.id} data-reading-unit={item.id} hidden={ready && !showAll && index !== active}>
            {item.sections.map(renderSection)}
          </div>)}
        </article>
        <div className="reader-completion">
          <div><p>{currentComplete ? (showAll ? 'مطالعه‌ی این فصل را ثبت کرده‌اید.' : 'این بخش را خوانده‌اید.') : 'آماده‌ی قدم بعدی هستید؟'}</p><span>پیشرفت با تأیید شما روی همین مرورگر ثبت می‌شود.</span></div>
          <button type="button" onClick={markRead} disabled={saving || (showAll && currentComplete)} className="reader-complete-button">{saving ? 'در حال ثبت…' : showAll ? (currentComplete ? 'مطالعه ثبت شد' : 'کل فصل را خواندم') : currentComplete ? 'مرور شد؛ ادامه' : active === units.length - 1 ? 'این بخش را خواندم' : 'خواندم؛ ادامه می‌دهم'}</button>
        </div>
        {storageNotice && <p className="reader-storage-notice" role="status">{storageNotice}</p>}
        {active === units.length - 1 && <div className="reader-finish-links"><Link href={`/workbook?chapter=${chapterId}`}>رفتن به تمرین‌های فصل</Link>{nextChapterSlug && <Link href={`/course/${nextChapterSlug}`}>شروع فصل بعد</Link>}</div>}
      </div>
    </div>
    <dialog ref={outline} onKeyDown={trapDialogTab} className="reader-outline-dialog" aria-labelledby="reader-outline-title" onClick={event => { if (event.target === outline.current) outline.current.close(); }} onClose={() => { if (restoreOutlineFocus.current) outlineButton.current?.focus({ preventScroll: true }); restoreOutlineFocus.current = true; }}>
      <div className="reader-outline-dialog-inner"><div className="reader-dialog-heading"><h2 id="reader-outline-title">فهرست فصل {toPersianNumber(chapterId)}</h2><button type="button" aria-label="بستن فهرست فصل" onClick={() => outline.current?.close()}>✕</button></div>{lessonOutline(true)}</div>
    </dialog>
    <nav className="reader-dock" aria-label="جابه‌جایی بین بخش‌ها">
      <button type="button" disabled={active === 0} onClick={() => navigate(active - 1)}>بخش قبلی</button>
      <span><strong>{toPersianNumber(readUnits)}</strong> از {toPersianNumber(units.length)} بخش خوانده‌شده</span>
      {active < units.length - 1 ? <button type="button" className="reader-dock-next" onClick={() => navigate(active + 1)}>بخش بعدی</button> : <Link className="reader-dock-next" href={`/workbook?chapter=${chapterId}`}>دفتر تمرین</Link>}
    </nav>
  </div>;
}
