#!/usr/bin/env tsx
/**
 * Content extraction script: DOCX → structured JSON
 * Run with: npm run extract
 *
 * IMPORTANT: Never processes the knowledge base (هسته_دانشی) file.
 * Only the book and workbook are extracted for public use.
 */

import { readFileSync, writeFileSync, mkdirSync, existsSync, copyFileSync, readdirSync, unlinkSync } from 'fs';
import { join, basename, dirname } from 'path';
import { fileURLToPath } from 'url';
import type {
  Chapter, Worksheet, ContentManifest, ChapterMeta, WorksheetMeta,
  ContentInventory, InventoryChapterEntry, InventoryWorksheetEntry,
} from '../lib/types.js';
import { chapterSlug } from './utils/slug.js';

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = join(__dirname, '..');

// Paths
const BOOK_PATH = join(ROOT, 'کتاب_جامع_کارآفرینی_نسخه_2.1.docx');
const WORKBOOK_PATH = join(ROOT, 'دفتر_تمرین_جامع_کارآفرینی_نسخه_2.1.docx');
const KNOWLEDGE_BASE_PATH = join(ROOT, 'هسته_دانشی_جامع_کارآفرینی_نسخه_2.1.docx');
const CONTENT_DIR = join(ROOT, 'content');
const CHAPTERS_DIR = join(CONTENT_DIR, 'chapters');
const WORKSHEETS_DIR = join(CONTENT_DIR, 'worksheets');
const DOWNLOADS_DIR = join(ROOT, 'public', 'downloads');

function ensureDir(dir: string) {
  if (!existsSync(dir)) mkdirSync(dir, { recursive: true });
}

function writeJSON(filePath: string, data: unknown) {
  writeFileSync(filePath, JSON.stringify(data, null, 2), 'utf-8');
}

// Guard: ensure we never process the knowledge base
function guardKnowledgeBase(path: string) {
  const name = basename(path);
  if (name.includes('هسته_دانشی') || name.includes('knowledge') || name.toLowerCase().includes('core')) {
    throw new Error(
      `🚫 SECURITY GUARD: Refusing to process knowledge base file: ${name}\n` +
      `This file must remain internal and never be extracted to public content.`
    );
  }
}

async function main() {
  console.log('🚀 Starting content extraction...\n');
  console.log('⚠️  Knowledge base file will NOT be processed (internal reference only)');
  console.log(`   KB path exists: ${existsSync(KNOWLEDGE_BASE_PATH)} — keeping internal\n`);

  // The guard is a function to call before processing any file, not for logging.
  // We only call it if we were about to process KB. Here we just log it's safe.

  ensureDir(CONTENT_DIR);
  ensureDir(CHAPTERS_DIR);
  ensureDir(WORKSHEETS_DIR);
  ensureDir(DOWNLOADS_DIR);

  // Check source files exist
  if (!existsSync(BOOK_PATH)) {
    console.error(`❌ Book not found: ${BOOK_PATH}`);
    process.exit(1);
  }
  if (!existsSync(WORKBOOK_PATH)) {
    console.error(`❌ Workbook not found: ${WORKBOOK_PATH}`);
    process.exit(1);
  }

  guardKnowledgeBase(BOOK_PATH);
  guardKnowledgeBase(WORKBOOK_PATH);

  // Copy DOCX files to public downloads (book + workbook only)
  console.log('📦 Copying DOCX files to public/downloads/...');
  copyFileSync(BOOK_PATH, join(DOWNLOADS_DIR, 'book.docx'));
  copyFileSync(WORKBOOK_PATH, join(DOWNLOADS_DIR, 'workbook.docx'));
  console.log('  ✅ book.docx and workbook.docx copied\n');

  // Import extractors dynamically to avoid TypeScript module resolution issues
  const { extractChaptersFromBook } = await import('./extract-chapters.js');
  const { extractWorksheetsFromWorkbook } = await import('./extract-worksheets.js');

  // Extract chapters
  const { chapters, titlePageContent: bookTitlePage } = await extractChaptersFromBook(BOOK_PATH);

  // Extract worksheets
  const worksheets: Worksheet[] = await extractWorksheetsFromWorkbook(WORKBOOK_PATH);

  // Merge worksheets into chapters
  console.log('\n🔗 Merging worksheets into chapters...');
  for (const chapter of chapters) {
    chapter.worksheets = worksheets.filter((w) => w.chapterId === chapter.id);
    console.log(`  Chapter ${chapter.id}: ${chapter.worksheets.length} worksheets`);
  }

  // Write individual chapter files
  console.log('\n💾 Writing chapter files...');
  for (const chapter of chapters) {
    writeJSON(join(CHAPTERS_DIR, `${chapter.slug}.json`), chapter);
  }
  console.log(`  ✅ Wrote ${chapters.length} chapter files`);

  for (const name of readdirSync(WORKSHEETS_DIR)) {
    if (name.endsWith(".json")) unlinkSync(join(WORKSHEETS_DIR, name));
  }

  // Write individual worksheet files
  console.log('\n💾 Writing worksheet files...');
  for (const ws of worksheets) {
    writeJSON(join(WORKSHEETS_DIR, `${ws.id}.json`), ws);
  }
  console.log(`  ✅ Wrote ${worksheets.length} worksheet files`);

  // Build manifest
  const chapterMetas: ChapterMeta[] = chapters.map((ch) => ({
    id: ch.id,
    slug: ch.slug,
    title: ch.title,
    subtitle: ch.subtitle,
    description: ch.description,
    worksheetCount: ch.worksheets.length,
    coreWorksheetCount: ch.worksheets.filter((w) => w.category === 'core').length,
    estimatedReadMinutes: ch.estimatedReadMinutes,
  }));

  const worksheetMetas: WorksheetMeta[] = worksheets.map((ws) => ({
    id: ws.id,
    chapterId: ws.chapterId,
    chapterSlug: chapterSlug(ws.chapterId),
    title: ws.title,
    category: ws.category,
    estimatedMinutes: ws.estimatedMinutes,
  }));

  const coreCount = worksheets.filter((w) => w.category === 'core').length;
  const advancedCount = worksheets.filter((w) => w.category === 'advanced').length;
  const optionalCount = worksheets.filter((w) => w.category === 'optional').length;
  const totalGlossary = chapters.reduce((sum, ch) => sum + ch.glossaryTerms.length, 0);
  const totalRefs = chapters.reduce((sum, ch) => sum + ch.references.length, 0);

  const manifest: ContentManifest = {
    generatedAt: new Date().toISOString(),
    contentVersion: 'unknown', // version discrepancy unresolved — do not display publicly
    titlePageContent: {
      book: bookTitlePage || '(not detected)',
      workbook: '(see extraction logs)',
    },
    chapters: chapterMetas,
    worksheets: worksheetMetas,
    stats: {
      totalChapters: chapters.length,
      totalWorksheets: worksheets.length,
      coreWorksheets: coreCount,
      advancedWorksheets: advancedCount,
      optionalWorksheets: optionalCount,
      totalGlossaryTerms: totalGlossary,
      totalReferences: totalRefs,
    },
  };

  writeJSON(join(CONTENT_DIR, 'manifest.json'), manifest);
  console.log('\n✅ manifest.json written');

  // Build glossary
  const allGlossaryTerms = chapters.flatMap((ch) => ch.glossaryTerms);
  allGlossaryTerms.sort((a, b) => a.term.localeCompare(b.term, 'fa'));
  writeJSON(join(CONTENT_DIR, 'glossary.json'), allGlossaryTerms);
  console.log(`✅ glossary.json written (${allGlossaryTerms.length} terms)`);

  // Build references
  const allRefs = chapters.flatMap((ch) => ch.references);
  writeJSON(join(CONTENT_DIR, 'references.json'), allRefs);
  console.log(`✅ references.json written (${allRefs.length} refs)`);

  // Build inventory (traceability matrix)
  const inventory: ContentInventory = {
    generatedAt: new Date().toISOString(),
    chapters: chapters.map((ch): InventoryChapterEntry => ({
      chapterId: ch.id,
      title: ch.title,
      sectionCount: ch.sections.length,
      subsectionCount: ch.sections.reduce((sum, s) => sum + s.subsections.length, 0),
      objectiveCount: ch.learningObjectives.length,
      tableCount: ch.sections.flatMap(s => [...s.content, ...s.subsections.flatMap(sub => sub.content)]).filter(b => b.type === 'table').length,
      imageCount: ch.sections.flatMap(s => [...s.content, ...s.subsections.flatMap(sub => sub.content)]).filter(b => b.type === 'image').length,
      glossaryTermCount: ch.glossaryTerms.length,
      referenceCount: ch.references.length,
      worksheetIds: ch.worksheets.map((w) => w.id),
      projectId: `P${String(ch.id).padStart(2, '0')}`,
      status: ch.sections.length > 0 ? 'mapped' : 'partial',
      notes: ch.sections.length === 0 ? 'No sections extracted — may need manual review' : undefined,
    })),
    worksheets: worksheets.map((ws): InventoryWorksheetEntry => ({
      id: ws.id,
      chapterId: ws.chapterId,
      title: ws.title,
      category: ws.category,
      fieldCount: ws.fields.length,
      hasTableRows: ws.fields.some((f) => f.type === 'table-rows'),
      hasRepeatableGroups: (ws.repeatableGroups?.length ?? 0) > 0,
      linkedWorksheetIds: ws.relatedWorksheetIds ?? [],
      status: ws.fields.length > 0 ? 'mapped' : 'partial',
    })),
    unmappedItems: [],
  };

  // Log any chapters with no sections
  const partialChapters = inventory.chapters.filter((c) => c.status === 'partial');
  if (partialChapters.length > 0) {
    console.warn(`\n⚠️  ${partialChapters.length} chapters have no sections extracted:`);
    partialChapters.forEach((c) => console.warn(`  - Chapter ${c.chapterId}: ${c.title}`));
    inventory.unmappedItems.push(...partialChapters.map((c) => ({
      type: 'chapter-section',
      description: `Chapter ${c.chapterId}: no sections`,
      reason: 'Extraction may have failed for this chapter heading pattern',
    })));
  }

  writeJSON(join(CONTENT_DIR, 'inventory.json'), inventory);
  console.log('✅ inventory.json written');

  // Final summary
  console.log('\n' + '='.repeat(60));
  console.log('📊 EXTRACTION SUMMARY');
  console.log('='.repeat(60));
  console.log(`Chapters: ${chapters.length}/16`);
  console.log(`Worksheets: ${worksheets.length} (Core: ${coreCount}, Advanced: ${advancedCount}, Optional: ${optionalCount})`);
  console.log(`Glossary terms: ${totalGlossary}`);
  console.log(`References: ${totalRefs}`);
  console.log(`Book title page: "${bookTitlePage.substring(0, 80)}"`);
  console.log('='.repeat(60));

  if (chapters.length !== 16) {
    console.error(`\n❌ VALIDATION FAILED: Expected 16 chapters, got ${chapters.length}`);
    process.exit(1);
  }

  if (worksheets.length < 100) {
    console.warn(`\n⚠️  LOW WORKSHEET COUNT: ${worksheets.length} (expected ~280)`);
    console.warn('   This may indicate extraction issues. Check inventory.json for gaps.');
  }

  console.log('\n✅ Extraction complete!\n');
  console.log('Next steps:');
  console.log('  npm run build:search    # Build search index');
  console.log('  npm run build           # Production build');
}

main().catch((err) => {
  console.error('\n❌ Extraction failed:', err);
  process.exit(1);
});
