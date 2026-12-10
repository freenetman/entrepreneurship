import type { ContentBlock, Section } from './types';

export type ReadingKind = 'start' | 'story' | 'concept' | 'summary' | 'project' | 'practice' | 'bridge';

export interface ReadingUnit {
  id: string;
  title: string;
  kind: ReadingKind;
  sections: Section[];
  minutes: number;
}

export const readingKindLabels: Record<ReadingKind, string> = {
  start: 'شروع فصل', story: 'یک موقعیت برای فکر کردن', concept: 'یادگیری مفهوم',
  summary: 'مرور و جمع‌بندی', project: 'وقت ساختن', practice: 'خودت را بسنج', bridge: 'گام بعد',
};

export function toPersianNumber(value: number | string): string {
  return String(value).replace(/\d/g, digit => '۰۱۲۳۴۵۶۷۸۹'[Number(digit)]);
}

export function readableTitle(title: string): string {
  return title.replace(/^فصل\s+\S+\s*[:：–—-]?\s*/, '').replace(/^[۰-۹٠-٩0-9]+[.،\s]+/, '').trim();
}

export function isAnswerTitle(title: string): boolean {
  return /^(پاسخ[‌\s-]*نامه|راهنمای پاسخ|پاسخ پیشنهادی|پاسخ تشریحی)/.test(title);
}

export function sectionKind(title: string): ReadingKind {
  title = readableTitle(title);
  if (/^(آغاز فصل|وعده فصل|اهداف یادگیری)/.test(title)) return 'start';
  if (/^سناریوی/.test(title)) return 'story';
  if (/^پروژه/.test(title)) return 'project';
  if (/^(ارزیابی|تمرین سناریویی|پرسش پایانی)/.test(title) || isAnswerTitle(title)) return 'practice';
  if (/^جمع[‌\s]*بندی/.test(title)) return 'summary';
  if (/^(پل به فصل|تصمیم پایان دوره)/.test(title)) return 'bridge';
  return 'concept';
}

/** Use the lesson's own stated deliverable, including the later chapters' project headings. */
export function chapterOutcome(sections: Section[]): string {
  const stated = sections.flatMap(section => section.content)
    .find(block => block.type === 'paragraph' && block.text?.startsWith('خروجی عملی'))?.text;
  if (stated) return stated.replace(/^خروجی عملی\s*[:：]?\s*/, '');
  const project = sections.find(section => sectionKind(section.title) === 'project');
  return project ? readableTitle(project.title).replace(/^پروژه[^:：]*[:：]\s*/, '') : '';
}

function blockText(block: ContentBlock): string {
  return [block.text, ...(block.items ?? []), ...(block.headers ?? []),
    ...(block.rows ?? []).flat(), ...(block.content ?? []).map(blockText)].filter(Boolean).join(' ');
}

export function sectionWordCount(section: Section): number {
  const text = [...section.content, ...section.subsections.flatMap(sub => sub.content)].map(blockText).join(' ');
  return text.split(/\s+/).filter(Boolean).length;
}

/** Group at the source's section boundaries. Every original section and anchor survives. */
export function buildReadingUnits(sections: Section[]): ReadingUnit[] {
  const units: ReadingUnit[] = [];
  let words = 0;
  for (const section of sections) {
    const kind = sectionKind(section.title);
    const count = sectionWordCount(section);
    let current = units.at(-1);
    if (!current || current.kind !== kind ||
      (kind !== 'start' && (words + count > 650 || current.sections.length >= 4))) {
      current = { id: section.id, title: kind === 'start' ? 'از این فصل چه می‌خواهیم؟' : readableTitle(section.title), kind, sections: [], minutes: 1 };
      units.push(current);
      words = 0;
    }
    current.sections.push(section);
    words += count;
    current.minutes = Math.max(1, Math.ceil(words / 200));
  }
  return units;
}

export function findReadingUnit(units: ReadingUnit[], anchor: string): number {
  return units.findIndex(unit => unit.sections.some(section =>
    section.id === anchor || section.subsections.some(sub => sub.id === anchor)));
}

export function decodeAnchor(hash: string): string {
  try { return decodeURIComponent(hash.replace(/^#/, '')); } catch { return ''; }
}
