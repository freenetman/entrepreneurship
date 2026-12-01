'use client';

import { useState } from 'react';
import { Button } from '@/components/ui';
import { InstallInstructions } from './install-instructions';
import { usePwaInstall } from './install-provider';
import { OfflineDownload } from './offline-download';

export function PwaInstallCard() {
  const { ready, installed, canInstall, prompting, platform, secure, notice, install, acknowledge } = usePwaInstall();
  const [showGuide, setShowGuide] = useState(false);

  function toggleGuide() {
    acknowledge();
    setShowGuide(value => !value);
  }

  return <section className="pwa-install-card" aria-labelledby="pwa-card-title" data-pwa-ready={ready} data-pwa-installed={installed}>
    <div className="pwa-card-heading">
      <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true"><rect x="5" y="2" width="14" height="20" rx="3" /><path d="M9 18h6M12 6v7m-3-3 3 3 3-3" /></svg>
      <h2 id="pwa-card-title">نصب و استفادهٔ آفلاین</h2>
    </div>
    <p>{installed ? 'وب‌اپ روی این دستگاه نصب شده است. می‌توانید از نشان برنامه وارد دوره شوید.' : 'دوره را به برنامه‌های دستگاه اضافه کنید تا از نشان آن وارد شوید. برای استفادهٔ آفلاین، محتوا را از همین بخش آماده کنید.'}</p>
    <div className="pwa-card-actions">
      {canInstall && !installed && <Button onClick={install} disabled={prompting}>{prompting ? 'در حال درخواست…' : 'نصب وب‌اپ'}</Button>}
      <Button variant={canInstall || installed ? 'outline' : 'default'} aria-expanded={showGuide} aria-controls="pwa-card-guide" onClick={toggleGuide} disabled={!ready}>
        {showGuide ? 'بستن راهنما' : installed ? 'راهنمای استفادهٔ آفلاین' : 'راهنمای نصب و آفلاین'}
      </Button>
    </div>
    {notice && <p className="pwa-notice" role="status">{notice}</p>}
    <div id="pwa-card-guide" hidden={!showGuide}>
      <InstallInstructions platform={platform} installed={installed} secure={secure} />
    </div>
    <OfflineDownload />
  </section>;
}
