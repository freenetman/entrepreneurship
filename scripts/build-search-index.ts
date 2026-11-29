#!/usr/bin/env tsx
/**
 * Build search index from content/ directory → public/search-index.json
 * Run with: npm run build:search
 */

import { readFileSync, writeFileSync, existsSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';
import type { Chapter, ContentManifest, GlossaryTerm, SearchDocument } from '../lib/types.js';
import { plainText } from '../lib/content-presentation.js';

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = join(__dirname, '..');
const CONTENT_DIR = join(ROOT, 'content');
const PUBLIC_DIR = join(ROOT, 'public');

function readJSON<T>(filePath: string): T {
  return JSON.parse(readFileSync(filePath, 'utf-8')) as T;
}

function flattenBlocks(blocks: { type: string; text?: string; items?: string[]; headers?: string[]; rows?: string[][] }[]): string {
  const parts: string[] = [];
  for (const block of blocks) {
    if (block.text) parts.push(block.text);
    if (block.items) parts.push(block.items.join(' '));
    if (block.headers) parts.push(block.headers.join(' '));
    if (block.rows) parts.push(block.rows.map((r) => r.join(' ')).join(' '));
  }
  return parts.join(' ');
}

async function main() {
  if (!existsSync(join(CONTENT_DIR, 'manifest.json'))) {
    console.error('❌ content/manifest.json not found. Run npm run extract first.');
    process.exit(1);
  }

  const manifest = readJSON<ContentManifest>(join(CONTENT_DIR, 'manifest.json'));
  const documents: SearchDocument[] = [];

  // Index chapters and their sections
  for (const chapterMeta of manifest.chapters) {
    const chapterPath = join(CONTENT_DIR, 'chapters', `${chapterMeta.slug}.json`);
    if (!existsSync(chapterPath)) continue;

    const chapter = readJSON<Chapter>(chapterPath);

    // Chapter document
    documents.push({
      id: `chapter-${chapter.id}`,
      type: 'chapter',
      title: chapter.title,
      body: [chapter.description, ...chapter.learningObjectives.map((o) => o.text)].join(' ').substring(0, 400),
      chapterId: chapter.id,
      chapterSlug: chapter.slug,
      url: `/course/${chapter.slug}`,
    });

    // Section documents
    for (const section of chapter.sections) {
      const body = flattenBlocks([
        ...section.content,
        ...section.subsections.flatMap((s) => [{ type: "heading", text: s.title }, ...s.content]),
      ]);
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
    documents.push({
      id: `worksheet-${wsMeta.id}`,
      type: 'worksheet',
      title: wsMeta.title,
      body: `فصل ${wsMeta.chapterId} ${wsMeta.category === 'core' ? 'ضروری' : wsMeta.category === 'advanced' ? 'تکمیلی' : 'اختیاری'}`,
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

  writeFileSync(
    join(PUBLIC_DIR, 'search-index.json'),
    JSON.stringify(documents.map(document => ({ ...document, title: plainText(document.title), body: plainText(document.body) })), null, 0), // compact for smaller file size
    'utf-8'
  );

  console.log(`✅ Search index built: ${documents.length} documents → public/search-index.json`);
  console.log(`   Chapter docs: ${documents.filter((d) => d.type === 'chapter').length}`);
  console.log(`   Section docs: ${documents.filter((d) => d.type === 'section').length}`);
  console.log(`   Worksheet docs: ${documents.filter((d) => d.type === 'worksheet').length}`);
  console.log(`   Glossary docs: ${documents.filter((d) => d.type === 'glossary').length}`);
}

main().catch((err) => {
  console.error('❌ Search index build failed:', err);
  process.exit(1);
});
