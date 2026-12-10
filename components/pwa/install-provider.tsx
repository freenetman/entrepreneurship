'use client';

import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Button } from '@/components/ui';
import { trapDialogTab } from '@/lib/dialog-focus';
import { OFFLINE_FALLBACK_PATH } from '@/lib/offline-shared';
import { isAnalyticsPromptPending } from '@/lib/prompt-priority';
import {
  getInstallPlatform, hasSeenInstallPrompt, INSTALL_PROMPT_DELAY_MS, INSTALL_PROMPT_SEEN_KEY, isStandalone, recordInstallVisit, rememberInstallPrompt,
  type InstallPlatform, type InstallPromptEvent,
} from '@/lib/pwa-install';
import { InstallInstructions } from './install-instructions';
import './pwa.css';

interface InstallContextValue {
  ready: boolean;
  installed: boolean;
  canInstall: boolean;
  prompting: boolean;
  platform: InstallPlatform;
  secure: boolean;
  notice: string;
  install: () => Promise<void>;
  acknowledge: () => void;
}

const InstallContext = createContext<InstallContextValue | null>(null);

export function usePwaInstall() {
  const context = useContext(InstallContext);
  if (!context) throw new Error('PWA installation controls must be inside PwaInstallProvider.');
  return context;
}

export function PwaInstallProvider({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const [ready, setReady] = useState(false);
  const [secure, setSecure] = useState(false);
  const [platform, setPlatform] = useState<InstallPlatform>('desktop');
  const [installed, setInstalled] = useState(false);
  const [canInstall, setCanInstall] = useState(false);
  const [prompting, setPrompting] = useState(false);
  const [notice, setNotice] = useState('');
  const [mode, setMode] = useState<'intro' | 'guide'>('intro');
  const [seen, setSeen] = useState(false);
  const pendingEvent = useRef<InstallPromptEvent | null>(null);
  const promptInFlight = useRef(false);
  const installationConfirmed = useRef(false);
  const dialog = useRef<HTMLDialogElement>(null);
  const previousFocus = useRef<HTMLElement | null>(null);

  const acknowledge = useCallback(() => {
    rememberInstallPrompt();
    setSeen(true);
  }, []);

  useEffect(() => {
    const displayMode = window.matchMedia('(display-mode: standalone), (display-mode: minimal-ui), (display-mode: window-controls-overlay)');
    const updateDisplayMode = () => {
      if (isStandalone(displayMode)) {
        installationConfirmed.current = true;
        setInstalled(true);
        setCanInstall(false);
        pendingEvent.current = null;
        acknowledge();
        dialog.current?.close();
      }
    };
    const capturePrompt = (event: Event) => {
      const installEvent = event as InstallPromptEvent;
      if (typeof installEvent.prompt !== 'function') return;
      event.preventDefault();
      if (installationConfirmed.current) return;
      pendingEvent.current = installEvent;
      setCanInstall(true);
    };
    const onInstalled = () => {
      installationConfirmed.current = true;
      setInstalled(true);
      pendingEvent.current = null;
      setCanInstall(false);
      setNotice('برنامه نصب شد. از نشان آن در دستگاه برای باز کردن دوره استفاده کنید.');
      acknowledge();
      dialog.current?.close();
    };
    const onStorage = (event: StorageEvent) => {
      if (event.key === INSTALL_PROMPT_SEEN_KEY && event.newValue === '1') setSeen(true);
    };
    window.addEventListener('beforeinstallprompt', capturePrompt);
    window.addEventListener('appinstalled', onInstalled);
    window.addEventListener('storage', onStorage);
    displayMode.addEventListener('change', updateDisplayMode);
    setPlatform(getInstallPlatform());
    setSecure(window.isSecureContext && 'serviceWorker' in navigator);
    setSeen(hasSeenInstallPrompt());
    updateDisplayMode();
    setReady(true);
    return () => {
      window.removeEventListener('beforeinstallprompt', capturePrompt);
      window.removeEventListener('appinstalled', onInstalled);
      window.removeEventListener('storage', onStorage);
      displayMode.removeEventListener('change', updateDisplayMode);
    };
  }, [acknowledge]);

  // Wait for both thirty seconds and a second page; consent always has priority.
  useEffect(() => {
    if (!ready || !pathname) return;
    const visit = recordInstallVisit(pathname);
    if (!visit.visitedSecondPage || !secure || installed || seen || pathname === '/memorial' || pathname === OFFLINE_FALLBACK_PATH) return;
    let timer: ReturnType<typeof setTimeout>;
    const suggest = () => {
      if (hasSeenInstallPrompt() || installationConfirmed.current || !dialog.current) return;
      const editing = document.activeElement?.matches('input, textarea, select, [contenteditable="true"]');
      if (isAnalyticsPromptPending() || document.visibilityState !== 'visible' || editing || document.querySelector('dialog[open]')) {
        timer = setTimeout(suggest, 5000);
        return;
      }
      if (typeof dialog.current.showModal !== 'function') return;
      previousFocus.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
      setMode('intro');
      dialog.current.showModal();
      // Only a genuinely displayed suggestion consumes the one-time preference.
      acknowledge();
    };
    timer = setTimeout(suggest, Math.max(0, visit.startedAt + INSTALL_PROMPT_DELAY_MS - Date.now()));
    return () => clearTimeout(timer);
  }, [ready, secure, installed, seen, pathname, acknowledge]);

  useEffect(() => {
    // A client-side route change must not leave the modal covering the destination.
    dialog.current?.close();
  }, [pathname]);

  const install = useCallback(async () => {
    const event = pendingEvent.current;
    if (!event || promptInFlight.current || installationConfirmed.current) return;
    promptInFlight.current = true;
    pendingEvent.current = null;
    setCanInstall(false);
    setPrompting(true);
    setNotice('درخواست نصب را در پنجره‌ی مرورگر بررسی کنید.');
    acknowledge();
    dialog.current?.close();
    try {
      // Keep prompt() in the original click handler's user-activation stack.
      await event.prompt();
      const choice = await event.userChoice;
      if (!installationConfirmed.current) setNotice(choice.outcome === 'accepted'
        ? 'درخواست نصب تأیید شد؛ مرورگر نصب را تکمیل می‌کند. پس از پایان، نشان برنامه را در دستگاه پیدا کنید.'
        : 'نصب انجام نشد. هر زمان خواستید از همین بخش دوباره اقدام کنید یا راهنما را بخوانید.');
    } catch {
      if (!installationConfirmed.current) setNotice('پنجره‌ی نصب باز نشد. از راهنمای نصب و منوی مرورگر استفاده کنید.');
    } finally {
      promptInFlight.current = false;
      setPrompting(false);
    }
  }, [acknowledge]);

  return <InstallContext.Provider value={{ ready, installed, canInstall, prompting, platform, secure, notice, install, acknowledge }}>
    {children}
    <dialog
      ref={dialog}
      className="pwa-install-dialog"
      aria-labelledby="pwa-dialog-title"
      aria-describedby="pwa-dialog-description"
      onKeyDown={trapDialogTab}
      onClick={event => { if (event.target === dialog.current) dialog.current.close(); }}
      onClose={() => {
        if (previousFocus.current?.isConnected) previousFocus.current.focus({ preventScroll: true });
        previousFocus.current = null;
      }}
    >
      <div className="pwa-dialog-heading">
        <img src="/brand/logo-64.webp" alt="" width="48" height="48" />
        <button type="button" className="pwa-close" aria-label="بستن پیشنهاد نصب" onClick={() => dialog.current?.close()}>×</button>
      </div>
      <h2 id="pwa-dialog-title">یادگیری، همیشه دم دست</h2>
      <p id="pwa-dialog-description">«دانشی برای ساختن» را به صفحه‌ی اصلی دستگاه اضافه کنید تا از نشان آن وارد دوره شوید.</p>
      {mode === 'guide'
        ? <InstallInstructions platform={platform} installed={installed} secure={secure} />
        : <p className="pwa-dialog-offline">برای مطالعه‌ی بدون اینترنت، در صفحه‌ی «درباره» یک‌بار همه‌ی محتوا را آماده کنید. نصب به‌تنهایی دانلود را شروع نمی‌کند.</p>}
      <div className="pwa-dialog-actions">
        {canInstall && <Button onClick={install} disabled={prompting}>نصب</Button>}
        {mode === 'intro' && <Button variant={canInstall ? 'outline' : 'default'} onClick={() => setMode('guide')}>راهنما</Button>}
        <Button variant="ghost" onClick={() => dialog.current?.close()}>{mode === 'intro' ? 'فعلاً نه' : 'متوجه شدم'}</Button>
      </div>
      <p className="pwa-dialog-later">نصب و راهنما در صفحه‌ی <Link href="/about#app-and-data" onClick={() => dialog.current?.close()}>درباره</Link> در دسترس است.</p>
    </dialog>
  </InstallContext.Provider>;
}
