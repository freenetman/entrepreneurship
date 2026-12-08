'use client';

import { useEffect, useRef, useState } from 'react';
import { Button } from '@/components/ui';
import {
  fetchOfflineManifest, getOfflineStatus, offlineErrorMessage, prepareOfflinePackage,
  removeOfflinePackage, supportsOfflinePackage,
  type OfflineProgress, type OfflineStatus,
} from '@/lib/offline-package';
import type { OfflineManifest } from '@/lib/offline-shared';

const emptyStatus: OfflineStatus = { active: null, draft: null };
const megabytes = (bytes: number) => (bytes / 1_000_000).toLocaleString('fa-IR', { maximumFractionDigits: 1 });

export function OfflineDownload() {
  const [supported, setSupported] = useState<boolean | null>(null);
  const [online, setOnline] = useState(true);
  const [status, setStatus] = useState<OfflineStatus>(emptyStatus);
  const [manifest, setManifest] = useState<OfflineManifest | null>(null);
  const [progress, setProgress] = useState<OfflineProgress | null>(null);
  const [busy, setBusy] = useState<'checking' | 'downloading' | 'removing' | null>('checking');
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');
  const download = useRef<AbortController | null>(null);
  const mounted = useRef(false);
  // A ref closes the gap before React commits the busy-state render. It also
  // serializes check/remove/download actions in this tab.
  const operation = useRef<'checking' | 'downloading' | 'removing' | null>('checking');

  useEffect(() => {
    mounted.current = true;
    const supportedHere = supportsOfflinePackage();
    setSupported(supportedHere);
    setOnline(navigator.onLine);
    const controller = new AbortController();
    const updateConnection = () => setOnline(navigator.onLine);
    window.addEventListener('online', updateConnection);
    window.addEventListener('offline', updateConnection);
    if (supportedHere) {
      // Only a small inventory is requested here. No page is downloaded until a click.
      Promise.allSettled([
        getOfflineStatus(),
        navigator.onLine ? fetchOfflineManifest(controller.signal) : Promise.resolve(null),
      ]).then(([saved, available]) => {
        if (!mounted.current) return;
        if (saved.status === 'fulfilled') setStatus(saved.value);
        else setError(offlineErrorMessage(saved.reason));
        if (available.status === 'fulfilled') setManifest(available.value);
        operation.current = null;
        setBusy(null);
      });
    } else {
      operation.current = null;
      setBusy(null);
    }
    return () => {
      mounted.current = false;
      operation.current = null;
      controller.abort();
      download.current?.abort();
      window.removeEventListener('online', updateConnection);
      window.removeEventListener('offline', updateConnection);
    };
  }, []);

  useEffect(() => {
    if (!supported || busy) return;
    let active = true;
    const refresh = () => {
      if (document.visibilityState !== 'visible') return;
      getOfflineStatus().then(saved => { if (active) setStatus(saved); }).catch(() => {
        if (active) setStatus(emptyStatus);
      });
    };
    window.addEventListener('focus', refresh);
    document.addEventListener('visibilitychange', refresh);
    const channel = 'BroadcastChannel' in window ? new BroadcastChannel('entrepreneurship-offline-download') : null;
    if (channel) channel.onmessage = refresh;
    return () => {
      active = false;
      window.removeEventListener('focus', refresh);
      document.removeEventListener('visibilitychange', refresh);
      channel?.close();
    };
  }, [supported, busy]);

  const ready = Boolean(status.active?.complete);
  const current = manifest ?? status.draft?.manifest ?? status.active?.manifest;
  const newer = Boolean(manifest && ready && status.active?.manifest.version !== manifest.version);
  const partial = Boolean(status.draft || (status.active && !status.active.complete));
  const percent = progress ? Math.min(100, Math.floor(100 * progress.completedBytes / progress.totalBytes)) : 0;
  const state = busy === 'downloading' ? 'downloading' : busy === 'checking' ? 'checking' : ready ? 'ready' : partial ? 'partial' : 'empty';

  async function checkForUpdate() {
    if (operation.current) return;
    operation.current = 'checking';
    setBusy('checking');
    setError('');
    setNotice('');
    try {
      const saved = await getOfflineStatus();
      setStatus(saved);
      const available = await fetchOfflineManifest();
      setManifest(available);
      if (saved.active?.complete && saved.active.manifest.version === available.version) {
        setNotice('نسخه‌ی آفلاین شما به‌روز و کامل است.');
      }
    } catch (error) { setError(offlineErrorMessage(error)); }
    finally {
      if (operation.current === 'checking') operation.current = null;
      if (mounted.current) setBusy(null);
    }
  }

  async function start() {
    if (operation.current) return;
    operation.current = 'downloading';
    const controller = new AbortController();
    download.current = controller;
    setBusy('downloading');
    setError('');
    setNotice('');
    setProgress(null);
    try {
      // Keep one manifest version for the whole resumable attempt. Re-fetching it
      // on every retry can switch cache namespaces during a rolling deployment and
      // discard useful partial progress. The mount check supplies the fresh version;
      // "Check for updates" explicitly refreshes it when a complete package exists.
      const available = manifest ?? await fetchOfflineManifest(controller.signal);
      if (!mounted.current) return;
      setManifest(available);
      const saved = await prepareOfflinePackage(available, controller.signal, value => {
        if (mounted.current) setProgress(value);
      });
      if (mounted.current) {
        setStatus(saved);
        setNotice('آماده‌سازی کامل شد. همه‌ی بخش‌ها در همین مرورگر یا برنامه، بدون اینترنت در دسترس‌اند.');
      }
    } catch (error) {
      if (mounted.current) {
        if (controller.signal.aborted) setNotice('دانلود متوقف شد. با زدن «ادامه»، بخش‌های باقی‌مانده دریافت می‌شوند.');
        else setError(offlineErrorMessage(error));
        try { setStatus(await getOfflineStatus()); } catch { /* The original error explains unavailable storage. */ }
      }
    } finally {
      if (download.current === controller) download.current = null;
      if (operation.current === 'downloading') operation.current = null;
      if (mounted.current) setBusy(null);
    }
  }

  async function remove() {
    if (operation.current) return;
    operation.current = 'removing';
    setBusy('removing');
    setError('');
    setNotice('');
    try {
      await removeOfflinePackage();
      setStatus(emptyStatus);
      setProgress(null);
      setNotice('محتوای آفلاین حذف شد. پاسخ‌ها و پیشرفت شما محفوظ‌اند.');
    } catch (error) { setError(offlineErrorMessage(error)); }
    finally {
      if (operation.current === 'removing') operation.current = null;
      if (mounted.current) setBusy(null);
    }
  }

  return <section className="pwa-offline-download" aria-labelledby="offline-download-title" data-offline-state={state}>
    <h3 id="offline-download-title">آماده‌سازی آفلاین</h3>
    <p>محتوای دوره را یک‌جا ذخیره کنید؛ نیازی به بازکردن صفحه‌ها نیست.</p>
    {supported === false ? <p className="pwa-notice">آماده‌سازی آفلاین در این مرورگر یا نشانی فعال نیست. نسخه‌ی اصلی سایت را با HTTPS در مرورگر به‌روز باز کنید.</p> : <>
      {ready && <p className="pwa-offline-ready" role="status">✓ همه‌ی بخش‌ها آفلاین آماده‌اند.{newer ? ' نسخه‌ی تازه‌ای برای دریافت موجود است.' : ''}</p>}
      {!ready && partial && <p className="pwa-notice">آماده‌سازی هنوز کامل نیست. برای دسترسی به همه‌ی صفحات، دریافت باقی‌مانده را ادامه دهید.</p>}
      {current && <p className="pwa-offline-size">حدود {megabytes(current.estimatedTransferBytes)} مگابایت دانلود و {megabytes(current.totalBytes)} مگابایت فضای دستگاه.</p>}
      {busy === 'downloading' && <div className="pwa-offline-progress">
        <progress value={progress?.completedBytes ?? 0} max={progress?.totalBytes ?? 1} aria-label="آماده‌سازی برای آفلاین" />
        <p role="status">{progress ? `${percent.toLocaleString('fa-IR')}٪ آماده شد` : 'در حال بررسی…'}</p>
        <p>تا پایان، صفحه را باز نگه دارید. دانلود را بعداً می‌توانید ادامه دهید.</p>
      </div>}
      <div className="pwa-card-actions">
        {busy === 'downloading'
          ? <Button variant="outline" onClick={() => download.current?.abort()}>توقف دانلود</Button>
          : ready && !newer && !partial
            ? <Button variant="outline" disabled={Boolean(busy) || !online} onClick={checkForUpdate}>بررسی به‌روزرسانی</Button>
            : <Button disabled={Boolean(busy) || !supported || !online} onClick={start}>
              {busy === 'checking' ? 'در حال بررسی…' : newer ? 'به‌روزرسانی آفلاین' : partial ? 'ادامه‌ی آماده‌سازی' : 'آماده‌سازی آفلاین'}
            </Button>}
        {(status.active || status.draft) && <Button variant="ghost" disabled={Boolean(busy)} onClick={remove}>حذف محتوای آفلاین</Button>}
      </div>
      {!online && !ready && <p>برای دریافت محتوا ابتدا به اینترنت وصل شوید.</p>}
      {error && <p className="pwa-notice" role="alert">{error}</p>}
      {notice && <p className="pwa-notice" role="status">{notice}</p>}
      <p className="pwa-offline-scope">پیوندهای بیرونی و فایل‌های دانلودی ذخیره نمی‌شوند. پاک‌کردن داده‌های سایت، محتوای آفلاین را حذف می‌کند.</p>
    </>}
  </section>;
}
