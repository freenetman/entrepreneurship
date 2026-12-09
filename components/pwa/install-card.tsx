'use client';

import { useState } from 'react';
import { Button } from '@/components/ui';
import { InstallInstructions } from './install-instructions';
import { usePwaInstall } from './install-provider';
import { OfflineDownload } from './offline-download';

export function PwaInstallCard() {
  const { ready, installed, canInstall, prompting, platform, secure, notice, install, acknowledge } = usePwaInstall();
  const [showGuide, setShowGuide] = useState(false);
  const installHelp = canInstall ? 'برای نصب، دکمه‌ی «نصب» را بزنید.' : 'برای نصب روی این دستگاه، راهنما را باز کنید.';

  function toggleGuide() {
    acknowledge();
    setShowGuide(value => !value);
  }

  return <section className="pwa-install-card" aria-labelledby="pwa-card-title" data-pwa-ready={ready} data-pwa-installed={installed}>
    <div className="pwa-card-heading">
      <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true"><rect x="5" y="2" width="14" height="20" rx="3" /><path d="M9 18h6M12 6v7m-3-3 3 3 3-3" /></svg>
      <h2 id="pwa-card-title">نصب و استفاده‌ی آفلاین</h2>
    </div>
    <p>{installed ? 'برنامه روی این دستگاه نصب است.' : `${installHelp} برای مطالعه‌ی بدون اینترنت، محتوا را یک‌بار آماده کنید.`}</p>
    <div className="pwa-card-actions">
      {canInstall && !installed && <Button onClick={install} disabled={prompting}>{prompting ? 'در حال درخواست…' : 'نصب'}</Button>}
      <Button variant={canInstall || installed ? 'outline' : 'default'} aria-expanded={showGuide} aria-controls="pwa-card-guide" onClick={toggleGuide} disabled={!ready}>
        {showGuide ? 'بستن راهنما' : 'راهنما'}
      </Button>
    </div>
    {notice && <p className="pwa-notice" role="status">{notice}</p>}
    <div id="pwa-card-guide" hidden={!showGuide}>
      <InstallInstructions platform={platform} installed={installed} secure={secure} />
    </div>
    <OfflineDownload />
  </section>;
}
