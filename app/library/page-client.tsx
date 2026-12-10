'use client';

import { useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent, type MouseEvent, type ReactNode } from 'react';

const tabs = [
  { id: 'glossary', label: 'واژه‌نامه' },
  { id: 'guides', label: 'راهنما و پیوست' },
  { id: 'references', label: 'منابع' },
  { id: 'downloads', label: 'دانلود' },
] as const;
type TabId = typeof tabs[number]['id'];

function requestedTab(fragment = window.location.hash): TabId {
  let hash = fragment.slice(1);
  try { hash = decodeURIComponent(hash); } catch { /* An incomplete URL fragment is not a tab. */ }
  if (hash === 'downloads' || hash === 'data-management') return 'downloads';
  if (hash === 'guides' || hash.startsWith('guide-')) return 'guides';
  if (hash === 'references') return 'references';
  return 'glossary';
}

function TabIcon({ id }: { id: TabId }) {
  return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    {id === 'glossary' ? <><path d="M12 5v15M3 4.5c3-.9 6-.4 9 1.6 3-2 6-2.5 9-1.6v14c-3-.9-6-.4-9 1.6-3-2-6-2.5-9-1.6z" /><path d="M6 9h3m-3 4h3m6-4h3m-3 4h3" /></> : null}
    {id === 'guides' ? <><path d="M8 3H4v18h16V3h-4M9 2h6v4H9zM8 11h8m-8 5h5" /></> : null}
    {id === 'references' ? <><path d="M14 4h6v6m0-6-9 9M10 4H4v16h16v-6" /></> : null}
    {id === 'downloads' ? <><path d="M12 3v12m-5-5 5 5 5-5M4 15v6h16v-6" /></> : null}
  </svg>;
}

/** Server HTML exposes the full library; hydration enhances the same content into tabs. */
export function LibraryPageClient({ glossary, guides, references, downloads }: Record<TabId, ReactNode>) {
  const [active, setActive] = useState<TabId>('glossary');
  const [enhanced, setEnhanced] = useState(false);
  const [locationRevision, setLocationRevision] = useState(0);
  const tabRefs = useRef<Partial<Record<TabId, HTMLAnchorElement>>>({});
  const scrollFromLocation = useRef(false);
  const restoreTabFocus = useRef<TabId | null>(null);
  const locationTab = useRef<TabId>('glossary');
  const panels = { glossary, guides, references, downloads };

  function rememberOutgoingFocus(next: TabId) {
    const focusedPanel = document.activeElement?.closest('.library-panel');
    const nextPanelId = next === 'glossary' ? 'library-panel-glossary' : next;
    // Capture focus before hiding its panel. A second history event can arrive
    // after the browser has already dropped focus to body; retain that request.
    if ((focusedPanel && focusedPanel.id !== nextPanelId) || restoreTabFocus.current) restoreTabFocus.current = next;
  }

  useEffect(() => {
    const sync = (event?: Event) => {
      const next = requestedTab();
      // Same-document traversal can restore or discard native focus before
      // popstate, then move focus again while processing the fragment. The
      // hashchange old URL also identifies a real tab transition if popstate
      // already updated our state.
      const previous = event instanceof HashChangeEvent
        ? requestedTab(new URL(event.oldURL).hash)
        : locationTab.current;
      const focused = document.activeElement;
      const inLibrary = focused === document.body || !focused || Boolean(focused.closest('[data-library-tabs]'));
      rememberOutgoingFocus(next);
      if (event && previous !== next && inLibrary) restoreTabFocus.current = next;
      locationTab.current = next;
      if (restoreTabFocus.current === next) tabRefs.current[next]?.focus({ preventScroll: true });
      scrollFromLocation.current = true;
      setActive(next);
      setEnhanced(true);
      setLocationRevision(value => value + 1);
    };
    sync();
    window.addEventListener('popstate', sync);
    window.addEventListener('hashchange', sync);
    return () => { window.removeEventListener('popstate', sync); window.removeEventListener('hashchange', sync); };
  }, []);

  useLayoutEffect(() => {
    if (!enhanced) return;
    if (restoreTabFocus.current === active) {
      tabRefs.current[active]?.focus({ preventScroll: true });
      // Keep the request until the browser has finished native hash/history
      // restoration; the frame below is the final focus reconciliation.
    }
  }, [enhanced, locationRevision, active]);

  useEffect(() => {
    if (!enhanced) return;
    const frame = requestAnimationFrame(() => {
      // Location links may point into a panel that was hidden before this render.
      let anchor = window.location.hash.slice(1);
      try { anchor = decodeURIComponent(anchor); } catch { anchor = ''; }
      const target = scrollFromLocation.current && anchor ? document.getElementById(anchor) : null;
      scrollFromLocation.current = false;
      if (target?.closest('.library-panel:not([hidden])')) {
        // A direct guide link also needs its native parent disclosures open.
        let parent = target.parentElement;
        while (parent && !parent.classList.contains('library-panel')) {
          if (parent instanceof HTMLDetailsElement) parent.open = true;
          parent = parent.parentElement;
        }
        if (target instanceof HTMLDetailsElement) target.open = true;
        target.scrollIntoView({ block: 'start', behavior: 'instant' });
      }
      if (restoreTabFocus.current === active) {
        const focused = document.activeElement;
        // Don't steal focus from a control outside the library (e.g. a modal).
        if (focused === document.body || !focused || focused.closest('[data-library-tabs]')) {
          tabRefs.current[active]?.focus({ preventScroll: true });
        }
        restoreTabFocus.current = null;
      }
    });
    return () => cancelAnimationFrame(frame);
  }, [enhanced, locationRevision, active]);

  function activate(id: TabId) {
    // A deliberate tab action supersedes any pending history restoration.
    restoreTabFocus.current = null;
    rememberOutgoingFocus(id);
    locationTab.current = id;
    scrollFromLocation.current = false;
    if (active !== id || window.location.hash !== `#${id}`) {
      const url = new URL(window.location.href);
      url.hash = id;
      window.history.pushState(null, '', url.pathname + url.search + url.hash);
    }
    setActive(id);
    // Keep the tab strip in place; only incoming/history links scroll to anchors.
  }

  function handleClick(event: MouseEvent<HTMLAnchorElement>, id: TabId) {
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    activate(id);
  }

  function handleKey(event: KeyboardEvent<HTMLAnchorElement>, id: TabId) {
    const current = tabs.findIndex(tab => tab.id === id);
    let next: number;
    if (event.key === 'ArrowLeft') next = (current + 1) % tabs.length;
    else if (event.key === 'ArrowRight') next = (current - 1 + tabs.length) % tabs.length;
    else if (event.key === 'Home') next = 0;
    else if (event.key === 'End') next = tabs.length - 1;
    else if (event.key === ' ') { event.preventDefault(); activate(id); return; }
    else return;
    event.preventDefault();
    const nextTab = tabs[next].id;
    activate(nextTab);
    tabRefs.current[nextTab]?.focus();
  }

  return <div className="library-workspace" data-library-tabs data-enhanced={enhanced ? 'true' : 'false'}>
    <nav className="library-tab-list" role={enhanced ? 'tablist' : undefined} aria-label="بخش‌های کتابخانه">
      {tabs.map(tab => <a key={tab.id} id={`library-tab-${tab.id}`} href={`#${tab.id}`} role={enhanced ? 'tab' : undefined}
        ref={element => { if (element) tabRefs.current[tab.id] = element; }}
        aria-controls={enhanced ? (tab.id === 'glossary' ? 'library-panel-glossary' : tab.id) : undefined}
        aria-selected={enhanced ? active === tab.id : undefined} tabIndex={enhanced && active !== tab.id ? -1 : 0}
        onClick={event => handleClick(event, tab.id)} onKeyDown={event => handleKey(event, tab.id)}>
        <TabIcon id={tab.id} /><span>{tab.label}</span>
      </a>)}
    </nav>
    {tabs.map(tab => <section key={tab.id} id={tab.id === 'glossary' ? 'library-panel-glossary' : tab.id}
      className={`library-panel library-panel-${tab.id}`} role={enhanced ? 'tabpanel' : undefined}
      aria-labelledby={`library-tab-${tab.id}`} tabIndex={enhanced ? 0 : undefined} hidden={enhanced && active !== tab.id}>
      {panels[tab.id]}
    </section>)}
  </div>;
}
