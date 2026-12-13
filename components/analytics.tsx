'use client';

import { useEffect, useRef, useState } from 'react';
import { usePathname } from 'next/navigation';
import { trapDialogTab } from '@/lib/dialog-focus';
import { PUBLIC_SITE_ORIGIN } from '@/lib/site-origin';
import { ANALYTICS_CONFIG_PATH, ANALYTICS_CONSENT_KEY, analyticsPath, analyticsReferrer, measurementId, isAdvancedRequestClick } from '@/lib/analytics-policy';
import { setAnalyticsPromptPending } from '@/lib/prompt-priority';

type Consent = 'granted' | 'denied' | null;
type GoogleWindow = Window & { dataLayer?: unknown[]; gtag?: (...args: unknown[]) => void } & Record<string, unknown>;
const google = () => window as unknown as GoogleWindow;
const denied = { analytics_storage: 'denied', ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied' };
const granted = { ...denied, analytics_storage: 'granted' };

function readConsent(): Consent {
  try {
    const value = localStorage.getItem(ANALYTICS_CONSENT_KEY);
    return value === 'granted' || value === 'denied' ? value : null;
  } catch { return null; }
}

function disable(id: string) { google()['ga-disable-' + id] = true; }

function removeAnalyticsCookies() {
  for (const cookie of document.cookie.split(';')) {
    const name = cookie.split('=')[0].trim();
    if (name === '_ga' || name.startsWith('_ga_')) {
      for (const domain of ['', '; Domain=' + location.hostname, '; Domain=.' + location.hostname]) {
        document.cookie = name + '=; Max-Age=0; Path=/; Secure; SameSite=Lax' + domain;
      }
    }
  }
}

export function Analytics() {
  const pathname = usePathname();
  const path = analyticsPath(pathname ?? '');
  const [id, setId] = useState<string | null>(null);
  const [configResolved, setConfigResolved] = useState(false);
  const [consent, setConsent] = useState<Consent>(null);
  const [online, setOnline] = useState(false);
  const [settings, setSettings] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  const footerTrigger = useRef<HTMLButtonElement>(null);
  const previousFocus = useRef<HTMLElement | null>(null);
  const prompted = useRef(false);
  const initialized = useRef(false);
  const lastPath = useRef<string | null>(null);
  const previousPath = useRef<string | null>(null);
  const currentId = useRef<string | null>(null);

  useEffect(() => {
    if (location.origin !== PUBLIC_SITE_ORIGIN) return;
    setConsent(readConsent());
    const update = () => {
      setOnline(navigator.onLine);
      if (!navigator.onLine && currentId.current) disable(currentId.current);
    };
    const storage = (event: StorageEvent) => {
      if (event.key !== ANALYTICS_CONSENT_KEY && event.key !== null) return;
      const next = readConsent();
      if (next !== 'granted' && currentId.current) disable(currentId.current);
      setConsent(next);
    };
    update();
    window.addEventListener('online', update);
    window.addEventListener('offline', update);
    window.addEventListener('storage', storage);
    return () => {
      window.removeEventListener('online', update);
      window.removeEventListener('offline', update);
      window.removeEventListener('storage', storage);
    };
  }, []);

  useEffect(() => {
    if (!online || location.origin !== PUBLIC_SITE_ORIGIN || id) return;
    const controller = new AbortController();
    setConfigResolved(false);
    fetch(ANALYTICS_CONFIG_PATH, { cache: 'no-store', signal: controller.signal })
      .then(response => response.ok ? response.json() : null)
      .then(config => {
        if (controller.signal.aborted) return;
        const valid = measurementId(typeof config?.measurementId === 'string' ? config.measurementId : undefined, location.origin);
        if (valid) { currentId.current = valid; disable(valid); setId(valid); }
      })
      .catch(() => { /* Measurement must not affect learning or offline use. */ })
      .finally(() => { if (!controller.signal.aborted) setConfigResolved(true); });
    return () => controller.abort();
  }, [online, id]);

  useEffect(() => {
    setAnalyticsPromptPending(location.origin === PUBLIC_SITE_ORIGIN && Boolean(path) && online
      && consent === null && (!configResolved || Boolean(id)));
    return () => setAnalyticsPromptPending(false);
  }, [path, online, consent, id, configResolved]);

  useEffect(() => {
    if (!id) return;
    if (!path || !online || consent !== 'granted') {
      disable(id);
      // Do not attribute a later pageview or referrer to an excluded route.
      if (!path || consent !== 'granted') { lastPath.current = null; previousPath.current = null; }
      return;
    }
    const w = google();
    w['ga-disable-' + id] = false;
    const pageLocation = PUBLIC_SITE_ORIGIN + path;
    const referrer = previousPath.current ? PUBLIC_SITE_ORIGIN + previousPath.current : analyticsReferrer(document.referrer);
    if (!initialized.current) {
      w.dataLayer = w.dataLayer || [];
      w.gtag = function () { w.dataLayer!.push(arguments); };
      w.gtag('consent', 'default', denied);
      w.gtag('consent', 'update', granted);
      w.gtag('js', new Date());
      w.gtag('config', id, {
        send_page_view: false, allow_google_signals: false, allow_ad_personalization_signals: false,
        page_location: pageLocation, page_referrer: referrer, page_title: path,
      });
      const script = document.createElement('script');
      script.async = true;
      script.referrerPolicy = 'no-referrer';
      script.src = 'https://www.googletagmanager.com/gtag/js?id=' + encodeURIComponent(id);
      document.head.appendChild(script);
      initialized.current = true;
    }
    w.gtag?.('set', { page_location: pageLocation, page_referrer: referrer, page_title: path });
    if (lastPath.current !== path) {
      w.gtag?.('event', 'page_view', { page_location: pageLocation, page_referrer: referrer, page_title: path, send_to: id });
      lastPath.current = path;
      previousPath.current = path;
    }
  }, [id, path, consent, online]);

  useEffect(() => {
    if (!id || !path || !online || consent !== 'granted') return;
    const send = (name: string, fields: Record<string, string> = {}) => {
      if (navigator.onLine && analyticsPath(location.pathname) && readConsent() !== 'denied' && google()['ga-disable-' + id] !== true) {
        google().gtag?.('event', name, { ...fields, page_location: PUBLIC_SITE_ORIGIN + analyticsPath(location.pathname), send_to: id });
      }
    };
    const onClick = (event: MouseEvent) => {
      const anchor = event.target instanceof Element ? event.target.closest('a[href]') : null;
      if (!(anchor instanceof HTMLAnchorElement)) return;
      const url = new URL(anchor.href);
      if (readConsent() === 'granted' && isAdvancedRequestClick(anchor.href, anchor.dataset.hamrahRequest)) {
        send('hamrah_advanced_email_click');
      }
      if (url.origin === PUBLIC_SITE_ORIGIN && /^\/downloads\/(book|workbook)\.pdf$/.test(url.pathname)) {
        send('file_download', { file_name: url.pathname.split('/').pop()!, file_extension: 'pdf' });
      }
      // Disable the already-loaded tag immediately for same-tab links to excluded routes.
      if (url.origin === PUBLIC_SITE_ORIGIN && !analyticsPath(url.pathname) && !event.ctrlKey && !event.metaKey && !event.shiftKey && !event.altKey && (!anchor.target || anchor.target === '_self')) disable(id);
    };
    const installed = () => send('pwa_installed');
    document.addEventListener('click', onClick, true);
    window.addEventListener('appinstalled', installed);
    return () => {
      document.removeEventListener('click', onClick, true);
      window.removeEventListener('appinstalled', installed);
    };
  }, [id, path, online, consent]);

  // Ask only on eligible, configured production pages, and never stack modals.
  useEffect(() => {
    if (!id || !path || !online || consent !== null || prompted.current) return;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const suggest = () => {
      if (readConsent() !== null || prompted.current || !dialog.current) return;
      if (document.visibilityState !== 'visible' || document.querySelector('dialog[open]') ||
          document.activeElement?.matches('input, textarea, select, [contenteditable="true"]')) {
        timer = setTimeout(suggest, 1000);
        return;
      }
      if (typeof dialog.current.showModal !== 'function') return;
      previousFocus.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
      dialog.current.showModal();
      prompted.current = true;
    };
    suggest();
    return () => clearTimeout(timer);
  }, [id, path, online, consent]);

  useEffect(() => {
    if (!path || consent !== null) dialog.current?.close();
  }, [path, consent]);

  function choose(next: Exclude<Consent, null>) {
    if (next === 'denied' && id) {
      disable(id);
      removeAnalyticsCookies();
    }
    try { localStorage.setItem(ANALYTICS_CONSENT_KEY, next); } catch { /* No persistent storage available. */ }
    setConsent(next);
    setSettings(false);
    dialog.current?.close();
  }

  if (!id || !path) return null;
  const showChoice = consent === null || settings;
  const explanation = 'با اجازه‌ی شما، Google Analytics برای سنجش استفاده از دوره فعال می‌شود و ممکن است کوکی و اطلاعات مرورگر و بازدید را پردازش کند. پاسخ تمرین‌ها، یادداشت‌ها و داده‌های شخصی یادگیری ارسال نمی‌شوند. رد کردن هیچ محدودیتی در استفاده از دوره ایجاد نمی‌کند.';
  return (
    <section aria-label="تنظیمات آمار بازدید" className="mx-auto max-w-5xl px-4 py-2 sm:px-6">
      <dialog ref={dialog} className="analytics-consent-dialog" aria-labelledby="analytics-consent-title" aria-describedby="analytics-consent-description"
        onKeyDown={trapDialogTab}
        onCancel={event => { event.preventDefault(); choose('denied'); }}
        onClose={() => {
          if (document.querySelector('dialog[open]')) return;
          const target = previousFocus.current;
          if (target?.isConnected && target !== document.body && target.getClientRects().length) target.focus({ preventScroll: true });
          else footerTrigger.current?.focus({ preventScroll: true });
          previousFocus.current = null;
        }}>
        <h2 id="analytics-consent-title" className="text-lg font-bold">آمار بازدید (اختیاری)</h2>
        <p id="analytics-consent-description" className="mt-3 text-sm leading-7 text-muted-foreground">{explanation}</p>
        <a href="https://policies.google.com/technologies/partner-sites?hl=fa" target="_blank" rel="noopener noreferrer" className="mt-3 inline-block text-sm text-primary underline">نحوه‌ی استفاده‌ی گوگل از داده‌ها</a>
        <div className="mt-5 grid grid-cols-2 gap-2">
          <button type="button" className="min-h-11 rounded-lg border border-border px-3 py-2 text-sm font-medium hover:bg-secondary" onClick={() => choose('denied')}>رد کردن</button>
          <button type="button" className="min-h-11 rounded-lg border border-border px-3 py-2 text-sm font-medium hover:bg-secondary" onClick={() => choose('granted')}>موافقت با آمار بازدید</button>
        </div>
      </dialog>
      {showChoice ? (
        <div className="flex flex-col gap-3 rounded-xl border border-border bg-card p-4 text-sm sm:flex-row sm:items-center">
          <div className="flex-1 space-y-1">
            <p className="font-bold text-foreground">آمار بازدید (اختیاری)</p>
            <p className="leading-7 text-muted-foreground">{explanation}</p>
            <a href="https://policies.google.com/technologies/partner-sites?hl=fa" target="_blank" rel="noopener noreferrer" className="text-primary underline">نحوه‌ی استفاده‌ی گوگل از داده‌ها</a>
          </div>
          <div className="flex flex-wrap gap-2">
            <button type="button" className="min-h-11 rounded-lg border border-border px-4 font-medium text-foreground hover:bg-secondary" onClick={() => choose('denied')}>رد کردن</button>
            <button type="button" className="min-h-11 rounded-lg border border-border px-4 font-medium text-foreground hover:bg-secondary" onClick={() => choose('granted')}>موافقت با آمار بازدید</button>
          </div>
        </div>
      ) : <button ref={footerTrigger} type="button" className="min-h-11 text-sm text-muted-foreground underline underline-offset-4" onClick={() => setSettings(true)}>تنظیمات حریم خصوصی و آمار بازدید</button>}
    </section>
  );
}
