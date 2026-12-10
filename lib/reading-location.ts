export const RECENT_READING_LOCATION_KEY = 'learning-location:recent';

export interface SavedReadingLocation {
  chapterId: number;
  anchor: string;
  updatedAt: number;
}

/** Reading position is separate from the learner's explicit completion records. */
export function saveReadingLocation(chapterId: number, anchor: string, updatedAt = Date.now()): void {
  try {
    localStorage.setItem(`learning-location:${chapterId}`, anchor);
    localStorage.setItem(RECENT_READING_LOCATION_KEY, JSON.stringify({ chapterId, anchor, updatedAt }));
  } catch { /* Reading remains available when browser storage is restricted. */ }
}

export function readRecentReadingLocation(): SavedReadingLocation | null {
  try {
    const raw = localStorage.getItem(RECENT_READING_LOCATION_KEY);
    if (!raw) return null;
    const value = JSON.parse(raw) as Partial<SavedReadingLocation>;
    if (!Number.isInteger(value?.chapterId) || Number(value.chapterId) < 1 || Number(value.chapterId) > 16 ||
      typeof value.anchor !== 'string' || typeof value.updatedAt !== 'number' || !Number.isFinite(value.updatedAt)) return null;
    return value as SavedReadingLocation;
  } catch { return null; }
}
