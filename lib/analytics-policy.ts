import { PUBLIC_SITE_ORIGIN } from './site-origin';
import { CONTACT_EMAIL } from './site-identity';

export const ANALYTICS_CONFIG_PATH = '/api/analytics-config';
export const ANALYTICS_CONSENT_KEY = 'entrepreneurship:analytics-consent:v1';

export function measurementId(value: string | undefined, origin: string): string | null {
  const id = value?.trim() ?? '';
  return origin === PUBLIC_SITE_ORIGIN && /^G-[A-Z0-9]{6,20}$/.test(id) ? id : null;
}

// Only known educational routes, never personal progress, search, or memorial.
export function analyticsPath(pathname: string): string | null {
  const path = pathname.replace(/\/$/, '') || '/';
  return /^(?:\/|\/(?:workbook|library|about|hamrah)|\/course\/chapter-(?:0[1-9]|1[0-6])|\/workbook\/W-(?:0[1-9]|1[0-6])-\d{2})$/.test(path) ? path : null;
}

export function analyticsReferrer(referrer: string): string {
  try {
    const url = new URL(referrer);
    return ['https:', 'http:'].includes(url.protocol) && url.origin !== PUBLIC_SITE_ORIGIN ? url.origin + '/' : '';
  } catch { return ''; }
}

/** Recognize only the explicit request action; do not send its URL or email contents. */
export function isAdvancedRequestClick(href: string, marker: string | undefined): boolean {
  return marker === 'advanced' && href.startsWith('mailto:' + CONTACT_EMAIL + '?');
}
