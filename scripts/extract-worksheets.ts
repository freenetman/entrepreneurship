import mammoth from 'mammoth';
import { convertImage } from './utils/images';
import { parse, HTMLElement } from 'node-html-parser';
import { writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import type { Worksheet, WorksheetField } from '../lib/types';
import { parseChapterHTML } from './utils/html-parser';

const text = (node: HTMLElement) => node.structuredText.replace(/\s+/g, ' ').trim();

export async function extractWorksheetsFromWorkbook(path: string): Promise<Worksheet[]> {
  const { value } = await mammoth.convertToHtml({ path }, { convertImage });
  const nodes = parse(value).childNodes.filter((n): n is HTMLElement => n instanceof HTMLElement);
  const worksheets: Worksheet[] = [];
  const supplement: string[] = [];
  let current: { heading: string; chapterId: number; sequence: number; nodes: HTMLElement[] } | undefined;
  const finish = () => {
    if (!current) return;
    const { chapterId, sequence, heading, nodes } = current;
    const fields: WorksheetField[] = [];
    for (const node of nodes) {
      if (node.tagName.toLowerCase() !== 'table') continue;
      const rows = node.querySelectorAll('tr').map(r => r.querySelectorAll('th,td').map(text));
      if (!rows.length) continue;
      const headers = rows[0];
      const columns = headers.map((label, i) => ({ key: `col${i + 1}`, label: label || `ستون ${i + 1}`, inputType: 'text' as const }));
      fields.push({
        id: `f${fields.length + 1}`, type: 'table-rows', label: `جدول ${fields.length + 1}`,
        columns,
        initialRows: rows.slice(1).map(row => Object.fromEntries(columns.map((c, i) => [c.key, row[i] || '']))),
      });
    }
    if (!fields.length) fields.push({ id: 'f1', type: 'textarea', label: 'پاسخ شما', rows: 6 });
    worksheets.push({
      id: `W-${String(chapterId).padStart(2, '0')}-${String(sequence).padStart(2, '0')}`,
      chapterId, sequenceInChapter: sequence,
      title: heading.replace(/^W[-\s]?[0-9]{2}-[0-9]{2}\s*/i, '').replace(/\s*\|\s*مسیر:.*$/, ''),
      category: /Optional/i.test(heading) ? 'optional' : /Advanced/i.test(heading) ? 'advanced' : 'core',
      fields,
      instructions: parseChapterHTML('<h2>راهنمای برگه</h2>' + nodes.filter(n => n.tagName.toLowerCase() !== 'table').map(n => n.outerHTML).join(''), chapterId),
    });
    current = undefined;
  };
  for (const node of nodes) {
    const tag = node.tagName.toLowerCase();
    const heading = text(node);
    const match = /^W[-\s]?(\d{2})-(\d{2})\s/.exec(heading);
    if (/^h[12]$/.test(tag)) {
      finish();
      if (match) {
        current = { heading, chapterId: Number(match[1]), sequence: Number(match[2]), nodes: [] };
        continue;
      }
    }
    // H3 continuation headings belong to the existing numbered worksheet.
    if (current) current.nodes.push(node);
    else supplement.push(node.outerHTML.replace(/<(\/?)h1/g, '<$1h2'));
  }
  finish();
  if (worksheets.length !== 280 || new Set(worksheets.map(w => w.id)).size !== 280) throw new Error('Expected 280 unique numbered worksheets');
  const workbookGuide = parseChapterHTML('<h2>راهنمای دفتر تمرین</h2>' + supplement.join(''), 0)
    .map(section => ({
      ...section,
      content: section.content.filter(block => !/نسخه جامع\\s*[۰-۹0-9]+(?:[.٫][۰-۹0-9]+)?/.test([block.label ?? '', block.text ?? ''].join(' '))),
      subsections: section.subsections.map(sub => ({
        ...sub,
        content: sub.content.filter(block => !/نسخه جامع\\s*[۰-۹0-9]+(?:[.٫][۰-۹0-9]+)?/.test([block.label ?? '', block.text ?? ''].join(' '))),
      })),
    }));
  writeFileSync(join(dirname(path), 'content/workbook-guide.json'), JSON.stringify(workbookGuide, null, 2));
  return worksheets;
}
