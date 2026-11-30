import { toPersianNumber } from './reading-units';
import type { WorksheetCategory, WorksheetMeta } from './types';

/** Public labels are independent of the stable IDs used by URLs and saved answers. */
export function worksheetLabel(id: string): string {
  const sequence = id.match(/^W-\d{2}-(\d{2})$/)?.[1];
  return sequence ? 'تمرین ' + toPersianNumber(Number(sequence)) : 'تمرین';
}

export const worksheetCategoryLabels: Record<WorksheetCategory, string> = {
  core: 'ضروری', advanced: 'تکمیلی', optional: 'اختیاری',
};

export function normalizeWorkbookQuery(value: string): string {
  return value.normalize('NFKC')
    .replace(/[۰-۹]/g, digit => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(digit)))
    .replace(/[٠-٩]/g, digit => String('٠١٢٣٤٥٦٧٨٩'.indexOf(digit)))
    .replace(/ك/g, 'ک').replace(/ي/g, 'ی')
    .replace(/[\u200c\u200e\u200f]/g, ' ').replace(/\s+/g, ' ').trim().toLowerCase();
}

export function matchesWorksheetQuery(worksheet: WorksheetMeta, query: string): boolean {
  let normalized = normalizeWorkbookQuery(query);
  let matchesNumber = true;
  const sequence = Number(worksheet.id.split('-')[2]);
  normalized = normalized.replace(/تمرین\s*(\d+)/g, (_, number) => {
    if (sequence !== Number(number)) matchesNumber = false;
    return '';
  }).replace(/فصل\s*(\d+)/g, (_, number) => {
    if (worksheet.chapterId !== Number(number)) matchesNumber = false;
    return '';
  }).trim();
  if (!matchesNumber) return false;
  if (!normalized) return true;
  if (/^\d+$/.test(normalized)) return sequence === Number(normalized);
  const text = normalizeWorkbookQuery(worksheet.title + ' ' + worksheet.id + ' ' + worksheetLabel(worksheet.id) + ' فصل ' + worksheet.chapterId);
  return normalized.split(' ').every(word => text.includes(word));
}
