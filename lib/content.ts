import 'server-only';
import { readFileSync, existsSync } from 'fs';
import { join } from 'path';
import type {
  Section, Chapter, ContentManifest, GlossaryTerm, Reference,
  SearchDocument, ChapterMeta, WorksheetMeta, Worksheet,
} from './types';

const contentDir = join(process.cwd(), 'content');

function readJSON<T>(filePath: string): T {
  return JSON.parse(readFileSync(filePath, 'utf-8')) as T;
}

export function getManifest(): ContentManifest {
  return readJSON<ContentManifest>(join(contentDir, 'manifest.json'));
}

export function getAllChapterMetas(): ChapterMeta[] {
  return getManifest().chapters;
}

export function getAllWorksheetMetas(): WorksheetMeta[] {
  return getManifest().worksheets;
}

export function getChapter(slug: string): Chapter | null {
  if (!/^chapter-(0[1-9]|1[0-6])$/.test(slug)) return null;
  const filePath = join(contentDir, 'chapters', `${slug}.json`);
  if (!existsSync(filePath)) return null;
  return readJSON<Chapter>(filePath);
}

export function getAllChapters(): Chapter[] {
  const metas = getAllChapterMetas();
  return metas.map((m) => getChapter(m.slug)).filter((c): c is Chapter => c !== null);
}

export function getWorksheet(id: string): Worksheet | null {
  if (!/^W-(0[1-9]|1[0-6])-\d{2}$/.test(id)) return null;
  const filePath = join(contentDir, 'worksheets', `${id}.json`);
  if (!existsSync(filePath)) return null;
  return readJSON<Worksheet>(filePath);
}

export function getGlossary(): GlossaryTerm[] {
  const filePath = join(contentDir, 'glossary.json');
  if (!existsSync(filePath)) return [];
  return readJSON<GlossaryTerm[]>(filePath);
}

export function getReferences(): Reference[] {
  const filePath = join(contentDir, 'references.json');
  if (!existsSync(filePath)) return [];
  return readJSON<Reference[]>(filePath);
}

export function getBookGuide(): Section[] {
  return readJSON<Section[]>(join(contentDir, 'book-guide.json'));
}
export function getWorkbookGuide(): Section[] {
  return readJSON<Section[]>(join(contentDir, 'workbook-guide.json'));
}
