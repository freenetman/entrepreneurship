'use client';

import { useLayoutEffect, useRef } from 'react';
import { usePathname } from 'next/navigation';

// These pages have no separate query/section history controller. Leave the
// reader, workbook, search and library to their existing navigation logic.
const staticPages = new Set(['/', '/hamrah', '/about', '/contact', '/terms', '/memorial']);
const historyKey = 'iranKarafarinReturnPosition';
type LinkPosition = { href: string; label: string; index: number; top: number };
type ReturnPosition = { url: string; y: number; link?: LinkPosition };
type RestoreJob = { position: ReturnPosition; deadline: number; stableSince: number; lastTarget: number | null };
// The Navigation API provides a key for the history entry, not just its URL.
// This is an optional backup if a router update discards our custom state.
function entryKey() {
  return (window as Window & { navigation?: { currentEntry?: { key?: string } } }).navigation?.currentEntry?.key;
}
const currentUrl = () => location.pathname + location.search + location.hash;

function matchingLinks(href: string, label: string) {
  return Array.from(document.querySelectorAll<HTMLAnchorElement>('#main-content a[href]'))
    .filter(link => link.getAttribute('href') === href && (link.textContent ?? '').trim() === label);
}

function savedPosition(state: unknown): ReturnPosition | null {
  const saved = (state as Record<string, unknown> | null)?.[historyKey] as ReturnPosition | undefined;
  if (!saved || saved.url !== currentUrl() || !Number.isFinite(saved.y)) return null;
  if (saved.link && (typeof saved.link.href !== 'string' || typeof saved.link.label !== 'string'
    || !Number.isInteger(saved.link.index) || saved.link.index < 0 || !Number.isFinite(saved.link.top))) return null;
  return saved;
}

/**
 * Native traversal can restore pixels before a remounted page has reached its
 * previous height (notably Hamrah's asynchronous offline card). Store the
 * departing link's viewport position on the EXISTING history entry. Restore
 * that position after a cross-page traversal, without replacing the URL,
 * adding history entries, or disabling the browser's own scroll restoration.
 */
export function NavigationReturnPosition() {
  const pathname = usePathname();
  const committedPath = useRef(pathname);
  const pending = useRef<RestoreJob | null>(null);
  const positions = useRef(new Map<string, ReturnPosition>());
  const frame = useRef(0);

  function cancel() {
    cancelAnimationFrame(frame.current);
    pending.current = null;
  }

  function schedule() {
    cancelAnimationFrame(frame.current);
    if (!pending.current) return;
    frame.current = requestAnimationFrame(() => {
      const job = pending.current;
      if (!job) return;
      if (job.position.url !== currentUrl()) { cancel(); return; }
      const now = performance.now();
      if (committedPath.current !== location.pathname) {
        if (now < job.deadline) schedule();
        else cancel();
        return;
      }

      const { position } = job;
      // The offline status and font metrics can settle after the route commit.
      // Keep observing the actual layout, rather than doing one pixel restore.
      const waitingForHamrah = location.pathname === '/hamrah' &&
        (!document.querySelector('.hamrah-page') ||
          !document.querySelector('[data-pwa-ready="true"]') ||
          !document.querySelector('[data-offline-state]:not([data-offline-state="checking"])'));
      const link = position.link;
      const anchor = link && matchingLinks(link.href, link.label)[link.index];
      if ((waitingForHamrah || (link && !anchor) || document.fonts?.status === 'loading') && now < job.deadline) {
        job.stableSince = 0;
        schedule();
        return;
      }

      if (anchor) {
        // Reopen disclosures containing the actual departing link before measuring.
        for (let parent = anchor.parentElement; parent; parent = parent.parentElement) {
          if (parent instanceof HTMLDetailsElement) parent.open = true;
        }
      }
      const root = document.scrollingElement ?? document.documentElement;
      const maxY = Math.max(0, root.scrollHeight - window.innerHeight);
      let rawTarget = position.y;
      if (anchor && link && anchor.getClientRects().length) {
        const rect = anchor.getBoundingClientRect();
        // A clicked link can be fractionally clipped at a viewport edge,
        // especially after scrollIntoView and pixel rounding. Preserve its
        // saved position where possible, but keep the whole link in view.
        const header = document.querySelector('.site-header')?.getBoundingClientRect();
        const inset = 4;
        const minimumTop = Math.max(inset, (header?.bottom ?? 0) + inset);
        const maximumTop = Math.max(minimumTop, window.innerHeight - rect.height - inset);
        const visibleTop = Math.max(minimumTop, Math.min(maximumTop, link.top));
        rawTarget = window.scrollY + rect.top - visibleTop;
      }
      const target = Math.max(0, Math.min(maxY, rawTarget));
      const needsScroll = Math.abs(window.scrollY - target) > 1;
      const changed = job.lastTarget === null || Math.abs(job.lastTarget - target) > 1;
      if (needsScroll || changed || !job.stableSince) job.stableSince = now;
      job.lastTarget = target;
      if (needsScroll) window.scrollTo({ top: target, behavior: 'instant' });

      // The browser/Next can apply its own restoration a frame later.
      // Stop once the actual target has been stable, or the deadline passes.
      if (now < job.deadline && now - job.stableSince < 250) schedule();
      else cancel();
    });
  }

  useLayoutEffect(() => {
    committedPath.current = pathname;
    schedule();
  }, [pathname]);

  useLayoutEffect(() => {
    function remember(event: MouseEvent) {
      cancel();
      if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey
        || !staticPages.has(location.pathname)) return;
      const target = event.target instanceof Element ? event.target.closest<HTMLAnchorElement>('a[href]') : null;
      if (!target || target.hasAttribute('download') || (target.target && target.target !== '_self')) return;
      const destination = new URL(target.href, location.href);
      if (destination.origin !== location.origin || destination.pathname === location.pathname) return;
      const position: ReturnPosition = { url: currentUrl(), y: scrollY };
      const href = target.getAttribute('href');
      if (href && target.closest('#main-content')) {
        const label = (target.textContent ?? '').trim();
        const index = matchingLinks(href, label).indexOf(target);
        if (index >= 0) position.link = { href, label, index, top: target.getBoundingClientRect().top };
      }
      const key = entryKey();
      if (key) {
        positions.current.set(key, position);
        // Keep this small and scoped to the currently loaded document.
        if (positions.current.size > 64) {
          const first = positions.current.keys().next().value;
          if (first !== undefined) positions.current.delete(first);
        }
      }
      // No URL argument: this only annotates the departing entry, preserving
      // all Next.js state. It is not a custom router push/replace operation.
      try { history.replaceState({ ...history.state, [historyKey]: position }, ''); }
      catch { /* Native history traversal remains available. */ }
    }

    function restore(state: unknown) {
      cancel();
      if (!staticPages.has(location.pathname)) return;
      const key = entryKey();
      const backup = key ? positions.current.get(key) : undefined;
      const position = savedPosition(state) ?? (backup?.url === currentUrl() ? backup : null);
      if (!position) return;
      pending.current = { position, deadline: performance.now() + 4000, stableSince: 0, lastTarget: null };
      schedule();
    }

    function onPop(event: PopStateEvent) {
      if (committedPath.current === location.pathname) { cancel(); return; }
      restore(event.state);
    }

    // Also cover a native cross-document history traversal when the browser
    // did not retain the old React tree. Never restore on an ordinary visit.
    const navigation = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming | undefined;
    if (navigation?.type === 'back_forward') restore(history.state);
    function onPageShow(event: PageTransitionEvent) {
      if (event.persisted) restore(history.state);
    }

    document.addEventListener('click', remember, true);
    window.addEventListener('popstate', onPop, true);
    window.addEventListener('pageshow', onPageShow);
    window.addEventListener('wheel', cancel, { passive: true });
    window.addEventListener('touchstart', cancel, { passive: true });
    window.addEventListener('pointerdown', cancel, { passive: true });
    window.addEventListener('keydown', cancel);
    return () => {
      cancel();
      document.removeEventListener('click', remember, true);
      window.removeEventListener('popstate', onPop, true);
      window.removeEventListener('pageshow', onPageShow);
      window.removeEventListener('wheel', cancel);
      window.removeEventListener('touchstart', cancel);
      window.removeEventListener('pointerdown', cancel);
      window.removeEventListener('keydown', cancel);
    };
  }, []);

  return null;
}
