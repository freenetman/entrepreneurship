export const INSTALL_PROMPT_SEEN_KEY = 'entrepreneurship:install-prompt-seen:v1';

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
