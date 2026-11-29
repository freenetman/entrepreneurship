import mammoth from 'mammoth';
import { parse, HTMLElement } from 'node-html-parser';
import type { Worksheet, WorksheetField, WorksheetCategory, FieldType, TableColumn, RepeatableGroup } from '../lib/types.js';

function cleanText(text: string): string {
  return text.replace(/ /g, ' ').replace(/\s+/g, ' ').trim();
}

// Detect field type from label/surrounding context
function detectFieldType(label: string, hint: string): FieldType {
  const combined = (label + ' ' + hint).toLowerCase();
  if (combined.includes('تاریخ')) return 'date';
  if (combined.includes('امتیاز') || combined.includes('رتبه') || combined.includes('rating')) return 'rating';
  if (combined.includes('چک') || combined.includes('انتخاب کنید') || combined.includes('علامت')) return 'checkbox';
  if (combined.includes('یکی از') || combined.includes('گزینه')) return 'radio';
  if (combined.includes('تعداد') || combined.includes('مبلغ') || combined.includes('عدد') || combined.includes('درصد')) return 'number';
  if (combined.includes('جدول') || combined.includes('لیست') || combined.includes('ماتریس')) return 'table-rows';
  if (label.length > 60 || combined.includes('توضیح') || combined.includes('شرح') || combined.includes('تحلیل')) return 'textarea';
  return 'text';
}

// Parse a table element to extract TableColumn definitions
function parseWorksheetTable(tableEl: HTMLElement): { columns: TableColumn[]; isRepeatable: boolean } {
  const headerRow = tableEl.querySelector('tr');
  if (!headerRow) return { columns: [], isRepeatable: false };

  const headers = headerRow.querySelectorAll('th,td').map((h) => cleanText(h.text));
  const columns: TableColumn[] = headers
    .filter((h) => h.length > 0)
    .map((h, i) => ({
      key: `col${i + 1}`,
      label: h,
      inputType: detectFieldType(h, '') === 'number' ? 'number' : 'text',
    }));

  const dataRows = tableEl.querySelectorAll('tr').slice(1);
  const isRepeatable = dataRows.length <= 3; // few rows = repeatable, many = static

  return { columns, isRepeatable };
}

interface WorksheetBlock {
  id: string;
  chapterId: number;
  sequence: number;
  title: string;
  category: WorksheetCategory;
  bodyNodes: HTMLElement[];
}

export async function extractWorksheetsFromWorkbook(workbookPath: string): Promise<Worksheet[]> {
  console.log(`\n📋 Extracting worksheets from: ${workbookPath}`);

  const result = await mammoth.convertToHtml(
    { path: workbookPath },
    {
      styleMap: [
        "p[style-name='Heading 1'] => h1:fresh",
        "p[style-name='Heading 2'] => h2:fresh",
        "p[style-name='Heading 3'] => h3:fresh",
        "p[style-name='Heading 4'] => h4:fresh",
        "p[style-name='heading 1'] => h1:fresh",
        "p[style-name='heading 2'] => h2:fresh",
        "p[style-name='heading 3'] => h3:fresh",
      ],
    }
  );

  const html = result.value;
  const root = parse(html);
  const allNodes = root.childNodes.filter((n): n is HTMLElement => n instanceof HTMLElement);

  const worksheetBlocks: WorksheetBlock[] = [];
  let currentBlock: WorksheetBlock | null = null;
  const idCounter: Record<number, number> = {};

  // Worksheet ID patterns: W-01-01, W01-01, برگه ۱-۱, etc.
  const wsIdPattern = /W[-\s]?(\d{1,2})[-\s](\d{1,2})|برگه\s+(\d{1,2})[-\s](\d{1,2})/i;
  // Category patterns
  const coreKeywords = ['ضروری', 'اصلی', 'core', 'پایه', 'الزامی'];
  const advancedKeywords = ['تکمیلی', 'پیشرفته', 'advanced', 'عمیق‌تر'];
  const optionalKeywords = ['اختیاری', 'optional', 'جانبی'];

  function detectCategory(text: string): WorksheetCategory {
    const lower = text.toLowerCase();
    if (optionalKeywords.some((k) => lower.includes(k))) return 'optional';
    if (advancedKeywords.some((k) => lower.includes(k))) return 'advanced';
    return 'core'; // default
  }

  function detectChapterId(text: string, wsId: string): number {
    // from ws id W-05-03 → chapter 5
    const match = wsId.match(/(\d{1,2})/);
    if (match) {
      const n = parseInt(match[1], 10);
      if (n >= 1 && n <= 16) return n;
    }
    // from text
    for (let ch = 16; ch >= 1; ch--) {
      if (text.includes(`فصل ${ch}`) || text.includes(`chapter ${ch}`)) return ch;
    }
    return 1;
  }

  for (const node of allNodes) {
    const tag = node.tagName?.toLowerCase() ?? '';
    const text = cleanText(node.text);

    const isHeading = tag === 'h1' || tag === 'h2' || tag === 'h3';

    if (isHeading && text) {
      const idMatch = text.match(wsIdPattern);

      if (idMatch || text.includes('برگه') || text.match(/W[-\s]?\d/i)) {
        // This is a worksheet heading
        if (currentBlock) worksheetBlocks.push(currentBlock);

        let wsId: string;
        if (idMatch) {
          const ch = idMatch[1] || idMatch[3];
          const seq = idMatch[2] || idMatch[4];
          wsId = `W-${ch.padStart(2, '0')}-${seq.padStart(2, '0')}`;
        } else {
          // Extract numbers from text
          const nums = text.match(/\d+/g);
          if (nums && nums.length >= 2) {
            wsId = `W-${nums[0].padStart(2, '0')}-${nums[1].padStart(2, '0')}`;
          } else if (nums && nums.length === 1) {
            const chId = parseInt(nums[0], 10);
            if (!idCounter[chId]) idCounter[chId] = 0;
            idCounter[chId]++;
            wsId = `W-${String(chId).padStart(2, '0')}-${String(idCounter[chId]).padStart(2, '0')}`;
          } else {
            wsId = `W-00-${String(worksheetBlocks.length + 1).padStart(2, '0')}`;
          }
        }

        const chapterId = detectChapterId(text, wsId);
        const category = detectCategory(text);

        currentBlock = {
          id: wsId,
          chapterId,
          sequence: worksheetBlocks.length + 1,
          title: text.replace(wsIdPattern, '').replace(/برگه\s*\d+[-\s]\d+/, '').trim() || text,
          category,
          bodyNodes: [],
        };
        continue;
      }
    }

    if (currentBlock) {
      currentBlock.bodyNodes.push(node);
    }
  }
  if (currentBlock) worksheetBlocks.push(currentBlock);

  console.log(`  Found ${worksheetBlocks.length} worksheet blocks`);

  const worksheets: Worksheet[] = [];
  const seenIds = new Set<string>();

  for (const block of worksheetBlocks) {
    // Deduplicate IDs
    let wsId = block.id;
    let suffix = 0;
    while (seenIds.has(wsId)) {
      suffix++;
      wsId = `${block.id}-${suffix}`;
    }
    seenIds.add(wsId);

    const fields: WorksheetField[] = [];
    const repeatableGroups: RepeatableGroup[] = [];
    let fieldIdx = 0;
    let description = '';
    let objective = '';

    for (const node of block.bodyNodes) {
      const tag = node.tagName?.toLowerCase() ?? '';
      const text = cleanText(node.text);

      if (!text) continue;

      if (tag === 'p' && fieldIdx === 0 && !description) {
        description = text;
        continue;
      }

      if (tag === 'p' && fieldIdx === 0 && !objective && text.includes('هدف')) {
        objective = text;
        continue;
      }

      if (tag === 'table') {
        const { columns, isRepeatable } = parseWorksheetTable(node);
        if (columns.length > 0) {
          if (isRepeatable) {
            repeatableGroups.push({
              id: `rg${repeatableGroups.length + 1}`,
              label: `ردیف ${repeatableGroups.length + 1}`,
              addLabel: 'افزودن ردیف',
              fields: columns.map((col) => ({
                id: col.key,
                type: (col.inputType as FieldType) || 'text',
                label: col.label,
              })),
            });
          } else {
            const fieldId = `f${++fieldIdx}`;
            fields.push({
              id: fieldId,
              type: 'table-rows',
              label: text || `جدول ${fieldIdx}`,
              columns,
            });
          }
        }
        continue;
      }

      if (tag === 'ul' || tag === 'ol') {
        const items = node.querySelectorAll('li').map((li) => ({ value: cleanText(li.text), label: cleanText(li.text) }));
        if (items.length > 0) {
          const fieldId = `f${++fieldIdx}`;
          fields.push({
            id: fieldId,
            type: items.length <= 6 ? 'checkbox' : 'textarea',
            label: `گزینه‌ها`,
            options: items.length <= 6 ? items : undefined,
          });
        }
        continue;
      }

      if (tag === 'p' || tag === 'h3' || tag === 'h4') {
        if (text.length < 150) {
          // Likely a field label or question
          const fieldId = `f${++fieldIdx}`;
          const fieldType = detectFieldType(text, '');
          const field: WorksheetField = {
            id: fieldId,
            type: fieldType,
            label: text,
          };
          if (fieldType === 'rating') {
            field.min = 1;
            field.max = 5;
          }
          if (fieldType === 'textarea') {
            field.rows = 4;
          }
          fields.push(field);
        }
        continue;
      }
    }

    // Ensure at least one field
    if (fields.length === 0 && repeatableGroups.length === 0) {
      fields.push({
        id: 'f1',
        type: 'textarea',
        label: 'پاسخ شما',
        rows: 4,
      });
    }

    const ws: Worksheet = {
      id: wsId,
      chapterId: block.chapterId,
      sequenceInChapter: block.sequence,
      title: block.title,
      description: description || undefined,
      objective: objective || undefined,
      category: block.category,
      fields,
      repeatableGroups: repeatableGroups.length > 0 ? repeatableGroups : undefined,
    };

    worksheets.push(ws);
  }

  const stats = {
    total: worksheets.length,
    core: worksheets.filter((w) => w.category === 'core').length,
    advanced: worksheets.filter((w) => w.category === 'advanced').length,
    optional: worksheets.filter((w) => w.category === 'optional').length,
  };
  console.log(`  ✅ Extracted ${stats.total} worksheets (Core: ${stats.core}, Advanced: ${stats.advanced}, Optional: ${stats.optional})`);

  return worksheets;
}
