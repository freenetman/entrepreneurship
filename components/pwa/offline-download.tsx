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
        setBusy(null);
      });
    } else setBusy(null);
    return () => {
      mounted.current = false;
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
    setBusy('checking');
    setError('');
    setNotice('');
    try {
      const saved = await getOfflineStatus();
      setStatus(saved);
      const available = await fetchOfflineManifest();
      setManifest(available);
      if (saved.active?.complete && saved.active.manifest.version === available.version) {
        setNotice('نسخهٔ آفلاین شما به‌روز و کامل است.');
      }
    } catch (error) { setError(offlineErrorMessage(error)); }
    finally { setBusy(null); }
  }

  async function start() {
    if (busy) return;
    const controller = new AbortController();
    download.current = controller;
    setBusy('downloading');
    setError('');
    setNotice('');
    setProgress(null);
    try {
      // Refresh the inventory on a deliberate retry/update, so a failed deployment
      // version does not leave the user retrying an obsolete file list forever.
      const available = await fetchOfflineManifest(controller.signal);
      if (!mounted.current) return;
      setManifest(available);
      const saved = await prepareOfflinePackage(available, controller.signal, value => {
        if (mounted.current) setProgress(value);
      });
      if (mounted.current) {
        setStatus(saved);
        setNotice('آماده‌سازی کامل شد. اکنون همهٔ بخش‌های سایت را در همین مرورگر یا وب‌اپ، بدون اینترنت باز کنید.');
      }
    } catch (error) {
      if (mounted.current) {
        if (controller.signal.aborted) setNotice('دانلود متوقف شد. با زدن «ادامهٔ آماده‌سازی»، بخش‌های باقی‌مانده دریافت می‌شوند.');
        else setError(offlineErrorMessage(error));
        try { setStatus(await getOfflineStatus()); } catch { /* The original error explains unavailable storage. */ }
      }
    } finally {
      if (mounted.current) setBusy(null);
      download.current = null;
    }
  }

  async function remove() {
    setBusy('removing');
    setError('');
    setNotice('');
    try {
      await removeOfflinePackage();
      setStatus(emptyStatus);
      setProgress(null);
      setNotice('محتوای آفلاین حذف شد. پاسخ‌ها و پیشرفت شما محفوظ‌اند.');
    } catch (error) { setError(offlineErrorMessage(error)); }
    finally { setBusy(null); }
  }

  return <section className="pwa-offline-download" aria-labelledby="offline-download-title" data-offline-state={state}>
    <h3 id="offline-download-title">همهٔ سایت، همراه شما</h3>
    <p>همهٔ فصل‌ها، تمرین‌ها، جستجو، واژه‌نامه و پیشرفت را یک‌جا برای آفلاین آماده کنید؛ نیازی به بازکردن تک‌تک صفحات نیست.</p>
    {supported === false ? <p className="pwa-notice">آماده‌سازی آفلاین در این مرورگر یا نشانی فعال نیست. نسخهٔ اصلی سایت را با HTTPS در مرورگر به‌روز باز کنید.</p> : <>
      {ready && <p className="pwa-offline-ready" role="status">✓ همهٔ بخش‌ها برای استفادهٔ آفلاین آماده‌اند.{newer ? ' نسخهٔ تازه‌ای برای دریافت موجود است.' : ''}</p>}
      {!ready && partial && <p className="pwa-notice">آماده‌سازی هنوز کامل نیست. برای دسترسی به همهٔ صفحات، دریافت باقی‌مانده را ادامه دهید.</p>}
      {current && <p className="pwa-offline-size">حدود {megabytes(current.estimatedTransferBytes)} مگابایت دانلود فشرده و {megabytes(current.totalBytes)} مگابایت فضای محتوا؛ حجم واقعی با مرورگر و سرور فرق می‌کند. فقط با انتخاب شما دانلود می‌شود.</p>}
      {busy === 'downloading' && <div className="pwa-offline-progress">
        <progress value={progress?.completedBytes ?? 0} max={progress?.totalBytes ?? 1} aria-label="آماده‌سازی برای آفلاین" />
        <p role="status">{progress ? `${percent.toLocaleString('fa-IR')}٪ آماده شد` : 'در حال بررسی نسخه و فضای ذخیره‌سازی…'}</p>
        <p>تا پایان، این صفحه را باز نگه دارید. با توقف یا قطع اتصال، می‌توانید بعداً ادامه دهید.</p>
      </div>}
      <div className="pwa-card-actions">
        {busy === 'downloading'
          ? <Button variant="outline" onClick={() => download.current?.abort()}>توقف دانلود</Button>
          : ready && !newer && !partial
            ? <Button variant="outline" disabled={Boolean(busy) || !online} onClick={checkForUpdate}>بررسی نسخهٔ تازه</Button>
            : <Button disabled={Boolean(busy) || !supported || !online} onClick={start}>
              {busy === 'checking' ? 'در حال بررسی…' : newer ? 'به‌روزرسانی نسخهٔ آفلاین' : partial ? 'ادامهٔ آماده‌سازی' : 'آماده‌سازی همهٔ بخش‌ها برای آفلاین'}
            </Button>}
        {(status.active || status.draft) && <Button variant="ghost" disabled={Boolean(busy)} onClick={remove}>حذف محتوای آفلاین</Button>}
      </div>
      {!online && !ready && <p>برای دریافت محتوا ابتدا به اینترنت وصل شوید.</p>}
      {error && <p className="pwa-notice" role="alert">{error}</p>}
      {notice && <p className="pwa-notice" role="status">{notice}</p>}
      <p className="pwa-offline-scope">لینک‌های بیرونی و فایل‌های دانلودی جزو این نسخه نیستند. پاک‌کردن داده‌های سایت یا کمبود فضای دستگاه ممکن است محتوای ذخیره‌شده را حذف کند.</p>
    </>}
  </section>;
}
