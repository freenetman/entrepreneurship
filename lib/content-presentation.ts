import type { ContentBlock, Reference } from './types';

const SOURCE_MARKER = /\[S\d{3}\]/g;

/** Only source markers are removed; worksheet placeholders such as [گروه] stay intact. */
export function removeSourceMarkers(text: string): string {
  return text.replace(SOURCE_MARKER, '').trim();
}

export function extractSourceIds(text: string): string[] {
  return [...new Set((text.match(SOURCE_MARKER) ?? []).map((marker) => marker.slice(1, -1)))];
}

export function resolveSourceReferences(ids: string[], references: Reference[]) {
  const catalog = new Map(references.map((reference) => [reference.id, reference]));
  return {
    references: ids.flatMap((id) => catalog.has(id) ? [catalog.get(id)!] : []),
    unresolvedIds: ids.filter((id) => !catalog.has(id)),
  };
}

export type TextPart =
  | { type: 'text'; text: string }
  | { type: 'sources'; ids: string[] }
  | { type: 'learning-link'; text: string; href: string };

const PROJECT_SECTIONS: Record<number, number> = {
  1: 19, 2: 25, 3: 26, 4: 22, 5: 20, 6: 22, 7: 22, 8: 19,
  9: 27, 10: 28, 11: 23, 12: 26, 13: 26, 14: 37, 15: 34, 16: 30,
};
const WORKSHEET_COUNTS: Record<number, number> = {
  1: 9, 2: 12, 3: 16, 4: 13, 5: 12, 6: 12, 7: 13, 8: 22,
  9: 16, 10: 18, 11: 21, 12: 18, 13: 18, 14: 28, 15: 28, 16: 24,
};
const fa = (value: number) => String(value).replace(/\d/g, (digit) => '۰۱۲۳۴۵۶۷۸۹'[Number(digit)]);

/** Source identifiers are internal; show the destination's ordinary learning name. */
export function resolveLearningLink(token: string): { text: string; href: string } | null {
  const match = token.match(/^([WP])-?(\d{2})(?:-(\d{2}))?$/);
  if (!match) return null;
  const chapter = Number(match[2]);
  if (chapter < 1 || chapter > 16) return null;
  if (match[1] === 'P' && !match[3]) {
    return { text: `پروژه فصل ${fa(chapter)}`, href: `/course/chapter-${match[2]}#ch${match[2]}-s${PROJECT_SECTIONS[chapter]}` };
  }
  if (match[1] === 'W' && !match[3]) {
    return { text: `تمرین‌های فصل ${fa(chapter)}`, href: `/workbook?chapter=${chapter}` };
  }
  if (match[1] === 'W' && match[3]) {
    const sequence = Number(match[3]);
    if (sequence < 1 || sequence > WORKSHEET_COUNTS[chapter]) return null;
    return { text: `تمرین ${fa(sequence)} فصل ${fa(chapter)}`, href: `/workbook/W-${match[2]}-${match[3]}` };
  }
  return null;
}

export function parseLearningText(text: string): TextPart[] {
  const parts: TextPart[] = [];
  // Adjacent references become one control; spaces between groups are not lost.
  const pattern = /(?:\[S\d{3}\])(?:[ \t]*\[S\d{3}\])*|\b(?:W-?\d{2}(?:-\d{2})?|P\d{2})\b/g;
  let cursor = 0;
  for (const match of text.matchAll(pattern)) {
    const start = match.index!;
    const link = match[0].startsWith('[S') ? null : resolveLearningLink(match[0]);
    let before = text.slice(cursor, start);
    // The DOCX says «برگه‌های W01 و پروژه P01»; avoid repeating those labels in web links.
    if (link && /^W-?\d{2}$/.test(match[0])) before = before.replace(/برگه‌های\s+$/, '');
    if (link && /^P\d{2}$/.test(match[0])) before = before.replace(/پروژه\s+$/, '');
    if (before) parts.push({ type: 'text', text: before });
    if (match[0].startsWith('[S')) parts.push({ type: 'sources', ids: extractSourceIds(match[0]) });
    else parts.push(link ? { type: 'learning-link', ...link } : { type: 'text', text: match[0] });
    cursor = start + match[0].length;
  }
  if (cursor < text.length) parts.push({ type: 'text', text: text.slice(cursor) });
  return parts;
}

export function plainText(text: string): string {
  return parseLearningText(text).map((part) => part.type === 'sources' ? '' : part.text).join('').trim();
}

export type PresentationTone = 'definition' | 'reflection' | 'tip' | 'warning' | 'example' | 'summary';
const CALLOUT_LABELS: [string, PresentationTone][] = [
  ['تعریف کاری فصل', 'definition'],
  ['توقف و تأمل', 'reflection'],
  ['پرسش آغاز فصل', 'reflection'],
  ['پرسش آغازین', 'reflection'],
  ['پرسش شخصی', 'reflection'],
  ['پرسش ضدسوگیری', 'reflection'],
  ['پرسش رهبری', 'reflection'],
  ['تعریف یک‌جمله‌ای', 'reflection'],
  ['نکته عملی', 'tip'],
  ['قاعده تصمیم', 'tip'],
  ['قاعده اجرایی', 'tip'],
  ['قاعده فصل', 'tip'],
  ['قاعده تمرکز', 'tip'],
  ['قاعده طراحی', 'tip'],
  ['اصل تصمیم', 'tip'],
  ['هشدار ضروری', 'warning'],
  ['کارآفرین قمارباز نیست', 'warning'],
  ['پیام مرکزی فصل', 'summary'],
  ['قالب صورت مسئله', 'example'],
  ['قالب جمله کار', 'example'],
  ['قالب جایگاه', 'example'],
];

export function splitCalloutText(text: string): { label: string; text: string; tone: PresentationTone } | null {
  const entry = CALLOUT_LABELS.find(([label]) => text.startsWith(`${label} `) || text.startsWith(`${label}:`));
  if (!entry) return null;
  return { label: entry[0], text: text.slice(entry[0].length).replace(/^[\s:：—–-]+/, ''), tone: entry[1] };
}

export interface PresentedBlock { block: ContentBlock; caption?: string }

/** Recover semantic lists and captions flattened by DOCX conversion, without changing source data. */
export function prepareContentBlocks(blocks: ContentBlock[]): PresentedBlock[] {
  const presented: PresentedBlock[] = [];
  for (let index = 0; index < blocks.length; index++) {
    const block = blocks[index];
    if (block.type === 'image') {
      const next = blocks[index + 1];
      const caption = next?.type === 'paragraph' && /^(?:نمودار|شکل|تصویر)\s+[۰-۹0-9]+\s*[—–:.-]/.test(next.text ?? '') ? next.text : undefined;
      presented.push({ block, caption });
      if (caption) index++;
      continue;
    }
    if (block.type === 'paragraph' && /^[•▪]\s*/.test(block.text ?? '')) {
      const items = [block.text!.replace(/^[•▪]\s*/, '')];
      while (blocks[index + 1]?.type === 'paragraph' && /^[•▪]\s*/.test(blocks[index + 1].text ?? '')) {
        items.push(blocks[++index].text!.replace(/^[•▪]\s*/, ''));
      }
      presented.push({ block: { type: 'unordered-list', items } });
      continue;
    }
    presented.push({ block });
  }
  return presented;
}

export function isSafeSourceUrl(url?: string): boolean {
  if (!url) return false;
  try { return ['https:', 'http:'].includes(new URL(url).protocol); } catch { return false; }
}

/** Preserve a source's scope and caveats while removing editorial labels and IDs. */
export function publicSourceNote(text: string, references: Reference[] = []): string {
  const titles = new Map(references.map(reference => [reference.id, reference.title]));
  return text
    .replace(/یادداشت دامنه:\s*(?:یادداشت ممیزی:\s*)?/g, 'دامنه‌ی استفاده: ')
    .replace(/یادداشت ممیزی:\s*/g, '')
    .replace(/این ممیزی/g, 'این بررسی')
    // Bracketed markers still belong to ReferenceText's citation controls.
    .replace(/(?<!\[)\bS\d{3}\b(?!\])/g, id => titles.has(id) ? `«${titles.get(id)}»` : id);
}

export function referenceCitationText(reference: Reference, references: Reference[] = []): string {
  return publicSourceNote((reference.author ?? '').split(/\s*—\s*(?:نشانی چاپی|تاریخ کنترل|دامنه استفاده)/)[0].trim(), references);
}
