#!/usr/bin/env tsx
/**
 * Build search index from content/ directory → public/search-index.json
 * Run with: npm run build:search
 */

import { readFileSync, writeFileSync, existsSync } from 'fs';
import { join, dirname, resolve } from 'path';
import { fileURLToPath } from 'url';
import type { Chapter, ContentBlock, ContentManifest, GlossaryTerm, SearchDocument, Section, Worksheet, WorksheetField } from '../lib/types.js';
import { plainText } from '../lib/content-presentation.js';
import { getChapterSeo } from '../lib/seo-copy.js';

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = join(__dirname, '..');
const CONTENT_DIR = join(ROOT, 'content');
const PUBLIC_DIR = join(ROOT, 'public');

function readJSON<T>(filePath: string): T {
  return JSON.parse(readFileSync(filePath, 'utf-8')) as T;
}

function flattenBlocks(blocks: ContentBlock[]): string {
  const parts: string[] = [];
  for (const block of blocks) {
    if (block.label) parts.push(block.label);
    if (block.text) parts.push(block.text);
    if (block.items) parts.push(block.items.join(' '));
    if (block.headers) parts.push(block.headers.join(' '));
    if (block.rows) parts.push(block.rows.map((r) => r.join(' ')).join(' '));
    if (block.content) parts.push(flattenBlocks(block.content));
  }
  return parts.join(' ');
}

function sectionText(section: Section): string {
  return [
    section.title,
    flattenBlocks(section.content),
    ...section.subsections.map(subsection => [subsection.title, flattenBlocks(subsection.content)].join(' ')),
  ].join(' ');
}

/** Index only the published prompts in source JSON, never saved learner answers. */
function fieldText(field: WorksheetField): string {
  return [
    /^جدول\s*[0-9۰-۹٠-٩]+$/.test(field.label) ? '' : field.label,
    field.hint, field.placeholder, field.evidencePrompt,
    ...(field.options ?? []).map(option => option.label),
    ...(field.columns ?? []).map(column => column.label),
    ...(field.initialRows ?? []).flatMap(row => Object.values(row)
      .filter((value): value is string => typeof value === 'string' && !/^[A-Z]-?\d+(?:-\d+)*$/.test(value))),
    ...Object.values(field.decisionFields ?? {}),
  ].filter(Boolean).join(' ');
}

function worksheetText(worksheet: Worksheet): string {
  return [
    worksheet.description, worksheet.objective,
    ...(worksheet.instructions ?? []).map(sectionText),
    ...worksheet.fields.map(fieldText),
    ...(worksheet.repeatableGroups ?? []).map(group => [group.label, ...group.fields.map(fieldText)].join(' ')),
  ].filter(Boolean).join(' ');
}

export function buildSearchDocuments(): SearchDocument[] {
  if (!existsSync(join(CONTENT_DIR, 'manifest.json'))) {
    throw new Error('content/manifest.json not found. Run npm run extract first.');
  }

  const manifest = readJSON<ContentManifest>(join(CONTENT_DIR, 'manifest.json'));
  const documents: SearchDocument[] = [];

  // Index chapters and their sections
  for (const chapterMeta of manifest.chapters) {
    const chapterPath = join(CONTENT_DIR, 'chapters', `${chapterMeta.slug}.json`);
    if (!existsSync(chapterPath)) continue;

    const chapter = readJSON<Chapter>(chapterPath);
    const seo = getChapterSeo(chapter);

    // Chapter document
    documents.push({
      id: `chapter-${chapter.id}`,
      type: 'chapter',
      title: seo.title,
      // Use the same descriptive title and summary that readers see, while
      // retaining the original title and topic headings as searchable terms.
      body: [seo.description, seo.summary, chapter.title, chapter.description,
        ...chapter.learningObjectives.map(objective => objective.text),
        ...chapter.sections.flatMap(section => [section.title, ...section.subsections.map(subsection => subsection.title)]),
      ].join(' '),
      chapterId: chapter.id,
      chapterSlug: chapter.slug,
      url: `/course/${chapter.slug}`,
    });

    // Section documents
    for (const section of chapter.sections) {
      const body = sectionText(section);
      documents.push({
        id: `section-${section.id}`,
        type: 'section',
        title: section.title,
        body,
        chapterId: chapter.id,
        chapterSlug: chapter.slug,
        url: `/course/${chapter.slug}#${section.id}`,
      });
    }
  }

  // Index worksheets
  for (const wsMeta of manifest.worksheets) {
    const worksheet = readJSON<Worksheet>(join(CONTENT_DIR, 'worksheets', `${wsMeta.id}.json`));
    documents.push({
      id: `worksheet-${wsMeta.id}`,
      type: 'worksheet',
      title: wsMeta.title,
      body: `${worksheetText(worksheet)} فصل ${wsMeta.chapterId} ${wsMeta.category === 'core' ? 'ضروری' : wsMeta.category === 'advanced' ? 'تکمیلی' : 'اختیاری'}`,
      chapterId: wsMeta.chapterId,
      chapterSlug: wsMeta.chapterSlug,
      url: `/workbook/${wsMeta.id}`,
    });
  }

  // Index glossary
  if (existsSync(join(CONTENT_DIR, 'glossary.json'))) {
    const glossary = readJSON<GlossaryTerm[]>(join(CONTENT_DIR, 'glossary.json'));
    for (const term of glossary) {
      if (!term.term || !term.definition) continue;
      documents.push({
        id: `glossary-${term.chapterId}-${term.term.replace(/\s+/g, '-')}`,
        type: 'glossary',
        title: term.term,
        body: term.definition,
        chapterId: term.chapterId,
        chapterSlug: `chapter-${String(term.chapterId).padStart(2, '0')}`,
        url: `/library?term=${encodeURIComponent(term.term)}#glossary`,
      });
    }
  }

  return documents.map(document => ({ ...document, title: plainText(document.title), body: plainText(document.body) }));
}

function main() {
  const documents = buildSearchDocuments();
  writeFileSync(
    join(PUBLIC_DIR, 'search-index.json'),
    JSON.stringify(documents), // compact for smaller file size
    'utf-8'
  );

  console.log(`✅ Search index built: ${documents.length} documents → public/search-index.json`);
  console.log(`   Chapter docs: ${documents.filter((d) => d.type === 'chapter').length}`);
  console.log(`   Section docs: ${documents.filter((d) => d.type === 'section').length}`);
  console.log(`   Worksheet docs: ${documents.filter((d) => d.type === 'worksheet').length}`);
  console.log(`   Glossary docs: ${documents.filter((d) => d.type === 'glossary').length}`);
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try { main(); } catch (error) {
    console.error('❌ Search index build failed:', error);
    process.exitCode = 1;
  }
}
