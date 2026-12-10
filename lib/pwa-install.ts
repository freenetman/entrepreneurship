export const INSTALL_PROMPT_SEEN_KEY = 'entrepreneurship:install-prompt-seen:v1';
export const INSTALL_VISIT_KEY = 'entrepreneurship:install-visit:v1';
export const INSTALL_PROMPT_DELAY_MS = 30_000;

interface InstallVisit {
  startedAt: number;
  firstPath: string;
  visitedSecondPage: boolean;
}

export type InstallPlatform = 'ios' | 'android' | 'desktop';

export interface InstallChoice {
  outcome: 'accepted' | 'dismissed';
  platform: string;
}

export interface InstallPromptEvent extends Event {
  prompt(): Promise<InstallChoice | void>;
  userChoice: Promise<InstallChoice>;
}

// The memory fallback also survives client-side navigation when storage is denied.
let seenInThisPage = false;
let visitInThisPage: InstallVisit | null = null;

// Keep only the first pathname and a second-page flag, never queries, hashes, or a browsing history.
// Session storage preserves the waiting period across reloads and full-page navigation in this tab.
export function recordInstallVisit(pathname: string, now = Date.now()): InstallVisit {
  let visit = visitInThisPage;
  try {
    const stored = JSON.parse(sessionStorage.getItem(INSTALL_VISIT_KEY) ?? 'null');
    if (stored && Number.isFinite(stored.startedAt) && stored.startedAt >= 0 && stored.startedAt <= now
      && typeof stored.firstPath === 'string' && stored.firstPath.startsWith('/')
      && typeof stored.visitedSecondPage === 'boolean') visit = stored;
  } catch { /* The in-memory visit still survives client-side navigation. */ }
  if (!visit || visit.startedAt > now) visit = { startedAt: now, firstPath: pathname, visitedSecondPage: false };
  if (pathname !== visit.firstPath) visit = { ...visit, visitedSecondPage: true };
  visitInThisPage = visit;
  try { sessionStorage.setItem(INSTALL_VISIT_KEY, JSON.stringify(visit)); } catch { /* Best effort. */ }
  return visit;
}

export function hasSeenInstallPrompt(): boolean {
  if (seenInThisPage) return true;
  for (const storageName of ['localStorage', 'sessionStorage'] as const) {
    try {
      if (window[storageName].getItem(INSTALL_PROMPT_SEEN_KEY) === '1') return true;
    } catch { /* Storage can be disabled without disabling the learning UI. */ }
  }
  return false;
}

export function rememberInstallPrompt(): void {
  seenInThisPage = true;
  for (const storageName of ['localStorage', 'sessionStorage'] as const) {
    try { window[storageName].setItem(INSTALL_PROMPT_SEEN_KEY, '1'); } catch { /* Best effort. */ }
  }
}

export function getInstallPlatform(): InstallPlatform {
  if (/iPad|iPhone|iPod/.test(navigator.userAgent)
    || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)) return 'ios';
  return /Android/.test(navigator.userAgent) ? 'android' : 'desktop';
}

export function isStandalone(displayMode: MediaQueryList): boolean {
  return displayMode.matches || (navigator as Navigator & { standalone?: boolean }).standalone === true;
}
