import { parse, HTMLElement, TextNode } from 'node-html-parser';
import type { ContentBlock, CalloutVariant, Section, SubSection } from '../../lib/types.js';
import { sectionId, subsectionId } from './slug.js';

function cleanText(text: string): string {
  return text.replace(/ /g, ' ').replace(/\s+/g, ' ').trim();
}

function nodeToText(el: HTMLElement): string {
  return cleanText(el.text);
}

function parseTableEl(el: HTMLElement): ContentBlock | null {
  const rows = el.querySelectorAll('tr');
  if (rows.length === 0) return null;

  let headers: string[] = [];
  const dataRows: string[][] = [];

  rows.forEach((row, i) => {
    const ths = row.querySelectorAll('th');
    const tds = row.querySelectorAll('td');
    if (ths.length > 0 && i === 0) {
      headers = ths.map((th) => cleanText(th.text));
    } else if (tds.length > 0) {
      dataRows.push(tds.map((td) => cleanText(td.text)));
    } else if (ths.length === 0 && tds.length === 0) {
      // skip empty row
    } else {
      // first row all tds = treat as data
      dataRows.push(row.querySelectorAll('td,th').map((c) => cleanText(c.text)));
    }
  });

  return { type: 'table', headers, rows: dataRows };
}

function detectCalloutVariant(text: string): CalloutVariant | null {
  const lower = text;
  if (lower.includes('نکته') || lower.includes('توجه')) return 'tip';
  if (lower.includes('مثال') || lower.includes('نمونه')) return 'example';
  if (lower.includes('هشدار') || lower.includes('خطر')) return 'warning';
  if (lower.includes('خلاصه') || lower.includes('جمع‌بندی')) return 'summary';
  return 'info';
}

export interface ParsedSection {
  id: string;
  title: string;
  content: ContentBlock[];
  subsections: SubSection[];
}

export function parseChapterHTML(html: string, chapterId: number): ParsedSection[] {
  const root = parse(html);
  const sections: ParsedSection[] = [];

  let currentSection: ParsedSection | null = null;
  let currentSubsection: SubSection | null = null;
  let sectionIdx = 0;
  let subIdx = 0;

  const children = root.childNodes;

  for (const node of children) {
    if (!(node instanceof HTMLElement)) continue;
    const tag = node.tagName?.toLowerCase() ?? '';
    const text = cleanText(node.structuredText);

    // Chapter lead paragraphs precede the first H2 in the source DOCX.
    // Keep them as a real section rather than silently dropping them.
    if (!currentSection && tag !== 'h2' && (text || node.querySelector('img'))) {
      currentSection = { id: sectionId(chapterId, sectionIdx++), title: 'آغاز فصل', content: [], subsections: [] };
    }
    const images = tag === 'img' ? [node] : node.querySelectorAll('img');
    for (const image of images) {
      const block: ContentBlock = { type: 'image', src: image.getAttribute('src'), alt: image.getAttribute('alt') || 'نمودار آموزشی منبع' };
      if (currentSubsection) currentSubsection.content.push(block);
      else if (currentSection) currentSection.content.push(block);
    }
    if (!text && tag !== 'table') continue;

    if (tag === 'h2') {
      if (currentSubsection && currentSection) {
        currentSection.subsections.push(currentSubsection);
        currentSubsection = null;
      }
      if (currentSection) sections.push(currentSection);
      currentSection = {
        id: sectionId(chapterId, sectionIdx),
        title: text,
        content: [],
        subsections: [],
      };
      sectionIdx++;
      subIdx = 0;
      continue;
    }

    if (tag === 'h3') {
      if (currentSubsection && currentSection) {
        currentSection.subsections.push(currentSubsection);
      }
      currentSubsection = {
        id: subsectionId(chapterId, sectionIdx - 1, subIdx),
        title: text,
        content: [],
      };
      subIdx++;
      continue;
    }

    if (tag === 'h4') {
      const block: ContentBlock = { type: 'heading', level: 4, text };
      if (currentSubsection) currentSubsection.content.push(block);
      else if (currentSection) currentSection.content.push(block);
      continue;
    }

    if (tag === 'p') {
      if (!text) continue;

      // Detect callout patterns: bold paragraph acting as callout header
      const strong = node.querySelector('strong');
      if (strong && cleanText(strong.text) === text && text.length < 60) {
        const variant = detectCalloutVariant(text) ?? 'info';
        const block: ContentBlock = { type: 'callout', variant, label: text, content: [] };
        if (currentSubsection) currentSubsection.content.push(block);
        else if (currentSection) currentSection.content.push(block);
        continue;
      }

      const block: ContentBlock = { type: 'paragraph', text };
      if (currentSubsection) currentSubsection.content.push(block);
      else if (currentSection) currentSection.content.push(block);
      continue;
    }

    if (tag === 'ul' || tag === 'ol') {
      const items = node.querySelectorAll('li').map((li) => cleanText(li.text)).filter(Boolean);
      if (items.length === 0) continue;
      const block: ContentBlock = {
        type: tag === 'ol' ? 'ordered-list' : 'unordered-list',
        items,
      };
      if (currentSubsection) currentSubsection.content.push(block);
      else if (currentSection) currentSection.content.push(block);
      continue;
    }

    if (tag === 'table') {
      const block = parseTableEl(node);
      if (!block) continue;
      if (currentSubsection) currentSubsection.content.push(block);
      else if (currentSection) currentSection.content.push(block);
      continue;
    }

    if (tag === 'blockquote') {
      const block: ContentBlock = { type: 'blockquote', text };
      if (currentSubsection) currentSubsection.content.push(block);
      else if (currentSection) currentSection.content.push(block);
      continue;
    }
  }

  // flush remaining
  if (currentSubsection && currentSection) {
    currentSection.subsections.push(currentSubsection);
  }
  if (currentSection) sections.push(currentSection);

  return sections;
}

// Extract glossary terms from bold text patterns like "**term**: definition"
export function extractGlossaryFromBlocks(blocks: ContentBlock[], chapterId: number) {
  const terms: { term: string; definition: string; chapterId: number }[] = [];
  for (const block of blocks) {
    if (block.type === 'paragraph' && block.text) {
      // Pattern: term: definition (bold term detected via bold HTML but we have plain text)
      // We look for lines starting with a word followed by colon
      const colonIdx = block.text.indexOf(':');
      if (colonIdx > 0 && colonIdx < 40) {
        const potentialTerm = block.text.substring(0, colonIdx).trim();
        const definition = block.text.substring(colonIdx + 1).trim();
        if (potentialTerm.split(' ').length <= 4 && definition.length > 20) {
          terms.push({ term: potentialTerm, definition, chapterId });
        }
      }
    }
  }
  return terms;
}
