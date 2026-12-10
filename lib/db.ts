'use client';

import { openDB, type IDBPDatabase } from 'idb';
import { RECENT_READING_LOCATION_KEY, saveReadingLocation } from './reading-location';

const DB_NAME = 'entrepreneurship-v1';
const DB_VERSION = 1;

export interface WorksheetAnswer {
  key: string;
  worksheetId: string;
  fieldId: string;
  value: string | string[] | number | Record<string, string | number>[];
  updatedAt: number;
}

export interface WorksheetStatus {
  worksheetId: string;
  isComplete: boolean;
  percentFilled: number;
  startedAt: number;
  completedAt?: number;
  lastUpdatedAt: number;
}

export interface ReadingProgress {
  chapterId: number;
  visitedSectionIds: string[];
  totalSections: number;
  percentComplete: number;
  startedAt: number;
  completedAt?: number;
  lastVisitedAt: number;
  lastSectionId: string;
}

let dbPromise: Promise<IDBPDatabase> | null = null;

function clearReadingLocations(): void {
  try {
    for (const key of Object.keys(localStorage)) {
      if (key === RECENT_READING_LOCATION_KEY || /^learning-location:(?:[1-9]|1[0-6])$/.test(key)) localStorage.removeItem(key);
    }
  } catch { /* Local reading is available even when browser storage is restricted. */ }
}

function getDB(): Promise<IDBPDatabase> {
  if (!dbPromise) {
    dbPromise = openDB(DB_NAME, DB_VERSION, {
      upgrade(db) {
        if (!db.objectStoreNames.contains('worksheet-answers')) {
          const answerStore = db.createObjectStore('worksheet-answers', { keyPath: 'key' });
          answerStore.createIndex('by-worksheet', 'worksheetId');
        }
        if (!db.objectStoreNames.contains('worksheet-status')) {
          db.createObjectStore('worksheet-status', { keyPath: 'worksheetId' });
        }
        if (!db.objectStoreNames.contains('reading-progress')) {
          db.createObjectStore('reading-progress', { keyPath: 'chapterId' });
        }
        if (!db.objectStoreNames.contains('preferences')) {
          db.createObjectStore('preferences', { keyPath: 'key' });
        }
      },
    });
  }
  return dbPromise;
}

export async function saveAnswer(
  worksheetId: string,
  fieldId: string,
  value: WorksheetAnswer['value']
): Promise<void> {
  const db = await getDB();
  const key = `${worksheetId}::${fieldId}`;
  const updatedAt = Date.now();
  const tx = db.transaction(['worksheet-answers', 'worksheet-status'], 'readwrite');
  await tx.objectStore('worksheet-answers').put({ key, worksheetId, fieldId, value, updatedAt });
  const status = await tx.objectStore('worksheet-status').get(worksheetId) as WorksheetStatus | undefined;
  await tx.objectStore('worksheet-status').put(status ? { ...status, lastUpdatedAt: updatedAt } : {
    worksheetId, isComplete: false, percentFilled: 0, startedAt: updatedAt, lastUpdatedAt: updatedAt,
  });
  await tx.done;
}

export async function getWorksheetAnswers(worksheetId: string): Promise<Map<string, WorksheetAnswer>> {
  const db = await getDB();
  const all = await db.getAllFromIndex('worksheet-answers', 'by-worksheet', worksheetId);
  return new Map(all.map((a) => [a.fieldId, a]));
}

export async function markWorksheetComplete(worksheetId: string, percentFilled: number): Promise<void> {
  const db = await getDB();
  const existing = await db.get('worksheet-status', worksheetId) as WorksheetStatus | undefined;
  await db.put('worksheet-status', {
    worksheetId,
    isComplete: true,
    percentFilled,
    startedAt: existing?.startedAt ?? Date.now(),
    completedAt: Date.now(),
    lastUpdatedAt: Date.now(),
  });
}

export async function markWorksheetStarted(worksheetId: string): Promise<void> {
  const db = await getDB();
  const tx = db.transaction('worksheet-status', 'readwrite');
  const existing = await tx.store.get(worksheetId) as WorksheetStatus | undefined;
  if (!existing || !existing.isComplete) {
    await tx.store.put(existing ? { ...existing, lastUpdatedAt: Date.now() } : {
      worksheetId,
      isComplete: false,
      percentFilled: 0,
      startedAt: Date.now(),
      lastUpdatedAt: Date.now(),
    });
  }
  await tx.done;
}

export async function getWorksheetStatus(worksheetId: string): Promise<WorksheetStatus | null> {
  const db = await getDB();
  return (await db.get('worksheet-status', worksheetId)) ?? null;
}

export async function getAllWorksheetStatuses(): Promise<WorksheetStatus[]> {
  const db = await getDB();
  return db.getAll('worksheet-status');
}

export async function clearWorksheetAnswers(worksheetId: string): Promise<void> {
  const db = await getDB();
  const all = await db.getAllFromIndex('worksheet-answers', 'by-worksheet', worksheetId);
  const tx = db.transaction('worksheet-answers', 'readwrite');
  await Promise.all(all.map((a) => tx.store.delete(a.key)));
  await tx.done;
  await db.delete('worksheet-status', worksheetId);
}

export async function updateReadingProgress(
  chapterId: number,
  sectionId: string,
  totalSections: number
): Promise<void> {
  const db = await getDB();
  const tx = db.transaction('reading-progress', 'readwrite');
  const existing = (await tx.store.get(chapterId)) as ReadingProgress | undefined;
  const visited = new Set(existing?.visitedSectionIds ?? []);
  visited.add(sectionId);
  const pct = totalSections > 0 ? Math.min(100, Math.round((visited.size / totalSections) * 100)) : 0;
  await tx.store.put({
    chapterId,
    visitedSectionIds: Array.from(visited),
    totalSections,
    percentComplete: pct,
    startedAt: existing?.startedAt ?? Date.now(),
    completedAt: pct >= 100 ? (existing?.completedAt ?? Date.now()) : undefined,
    lastVisitedAt: Date.now(),
    lastSectionId: sectionId,
  });
  await tx.done;
}

export async function getAllReadingProgress(): Promise<ReadingProgress[]> {
  const db = await getDB();
  return db.getAll('reading-progress');
}

export async function exportAllData(): Promise<string> {
  const db = await getDB();
  const [answers, statuses, progress] = await Promise.all([
    db.getAll('worksheet-answers'),
    db.getAll('worksheet-status'),
    db.getAll('reading-progress'),
  ]);
  return JSON.stringify({ version: 1, exportedAt: new Date().toISOString(), answers, statuses, progress }, null, 2);
}

export async function importData(json: string): Promise<void> {
  const data = JSON.parse(json);
  const object = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);
  const finite = (v: unknown) => typeof v === 'number' && Number.isFinite(v);
  const percentage = (v: unknown) => finite(v) && Number(v) >= 0 && Number(v) <= 100;
  const scalar = (v: unknown) => typeof v === 'string' || finite(v);
  const answerValue = (v: unknown) => scalar(v) || (Array.isArray(v) && v.every(item =>
    typeof item === 'string' || (object(item) && Object.values(item).every(scalar))));
  if (!object(data) || data.version !== 1 ||
      !Array.isArray(data.answers) || !Array.isArray(data.statuses) || !Array.isArray(data.progress) ||
      !data.answers.every((a: unknown) => object(a) && typeof a.worksheetId === 'string' && typeof a.fieldId === 'string' &&
        a.key === `${a.worksheetId}::${a.fieldId}` && answerValue(a.value) && finite(a.updatedAt)) ||
      !data.statuses.every((s: unknown) => object(s) && typeof s.worksheetId === 'string' && typeof s.isComplete === 'boolean' &&
        percentage(s.percentFilled) && finite(s.startedAt) && finite(s.lastUpdatedAt) && (s.completedAt === undefined || finite(s.completedAt))) ||
      !data.progress.every((p: unknown) => object(p) && Number.isInteger(p.chapterId) && Number(p.chapterId) >= 1 && Number(p.chapterId) <= 16 &&
        Array.isArray(p.visitedSectionIds) && p.visitedSectionIds.every(id => typeof id === 'string') &&
        Number.isInteger(p.totalSections) && Number(p.totalSections) > 0 && percentage(p.percentComplete) &&
        finite(p.startedAt) && finite(p.lastVisitedAt) && typeof p.lastSectionId === 'string' &&
        (p.completedAt === undefined || finite(p.completedAt)))) {
    throw new Error('فایل داده نامعتبر است');
  }
  const db = await getDB();
  const tx = db.transaction(['worksheet-answers', 'worksheet-status', 'reading-progress'], 'readwrite');
  await Promise.all([
    ...data.answers.map((a) => tx.objectStore('worksheet-answers').put(a)),
    ...data.statuses.map((s) => tx.objectStore('worksheet-status').put(s)),
    ...data.progress.map((p) => tx.objectStore('reading-progress').put(p)),
  ]);
  await tx.done;
  clearReadingLocations();
  try {
    for (const progress of data.progress) localStorage.setItem(`learning-location:${progress.chapterId}`, progress.lastSectionId);
    const recent = [...data.progress].sort((a, b) => b.lastVisitedAt - a.lastVisitedAt)[0];
    if (recent) saveReadingLocation(recent.chapterId, recent.lastSectionId, recent.lastVisitedAt);
  } catch { /* The imported IndexedDB progress remains the fallback. */ }
}

export async function clearAllData(): Promise<void> {
  const db = await getDB();
  const tx = db.transaction(['worksheet-answers', 'worksheet-status', 'reading-progress', 'preferences'], 'readwrite');
  await Promise.all([
    tx.objectStore('worksheet-answers').clear(),
    tx.objectStore('worksheet-status').clear(),
    tx.objectStore('reading-progress').clear(),
    tx.objectStore('preferences').clear(),
  ]);
  await tx.done;
  clearReadingLocations();
}
