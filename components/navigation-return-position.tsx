'use client';

import { useLayoutEffect, useRef } from 'react';
import { usePathname } from 'next/navigation';

// These pages have no separate query/section history controller. Leave the
// reader, workbook, search and library to their existing navigation logic.
const staticPages = new Set(['/', '/hamrah', '/about', '/contact', '/terms', '/memorial']);
const historyKey = 'iranKarafarinReturnPosition';
type LinkPosition = { href: string; label: string; index: number; top: number };
type ReturnPosition = { url: string; y: number; link?: LinkPosition };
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
  const pending = useRef<{ position: ReturnPosition; deadline: number } | null>(null);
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
      // A popstate event can precede the React commit of the restored route.
      if (committedPath.current !== location.pathname) return;
      const waitingForHamrah = location.pathname === '/hamrah' &&
        (!document.querySelector('.hamrah-page') ||
          document.querySelector('[data-pwa-ready="false"]') !== null ||
          document.querySelector('[data-offline-state="checking"]') !== null);
      const waitingForLink = job.position.link &&
        !matchingLinks(job.position.link.href, job.position.link.label)[job.position.link.index];
      if ((waitingForHamrah || waitingForLink || document.fonts?.status === 'loading') && performance.now() < job.deadline) {
        schedule();
        return;
      }
      // Let the browser and route-specific layout effects settle before the
      // fallback. Do not keep correcting scroll after the user interacts.
      frame.current = requestAnimationFrame(() => {
        if (pending.current !== job || job.position.url !== currentUrl()) return;
        const { link, y } = job.position;
        const anchor = link && matchingLinks(link.href, link.label)[link.index];
        if (anchor && link) {
          // A link in a collapsed station/disclosure must be visible again.
          for (let parent = anchor.parentElement; parent; parent = parent.parentElement) {
            if (parent instanceof HTMLDetailsElement) parent.open = true;
          }
          if (anchor.getClientRects().length) {
            window.scrollTo({ top: window.scrollY + anchor.getBoundingClientRect().top - link.top, behavior: 'instant' });
            pending.current = null;
            return;
          }
        }
        window.scrollTo({ top: y, behavior: 'instant' });
        pending.current = null;
      });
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
      // No URL argument: this only annotates the departing entry, preserving
      // all Next.js state. It is not a custom router push/replace operation.
      try { history.replaceState({ ...history.state, [historyKey]: position }, ''); }
      catch { /* Native history traversal remains available. */ }
    }

    function restore(state: unknown) {
      cancel();
      if (!staticPages.has(location.pathname)) return;
      const position = savedPosition(state);
      if (!position) return;
      pending.current = { position, deadline: performance.now() + 3000 };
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
