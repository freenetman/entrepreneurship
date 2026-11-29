export function calcChapterProgress(visitedCount: number, totalSections: number): number {
  if (totalSections === 0) return 0;
  return Math.min(100, Math.round((visitedCount / totalSections) * 100));
}

export function calcWorksheetProgress(completed: number, total: number): number {
  if (total === 0) return 0;
  return Math.min(100, Math.round((completed / total) * 100));
}

export function formatPersianPercent(n: number): string {
  return String(Math.round(n)).replace(/[0-9]/g, (d) => '۰۱۲۳۴۵۶۷۸۹'[parseInt(d)]) + '٪';
}
