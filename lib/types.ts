// Content block types for rendering educational text
export type ContentBlockType =
  | 'image'
  | 'paragraph'
  | 'heading'
  | 'unordered-list'
  | 'ordered-list'
  | 'blockquote'
  | 'callout'
  | 'table'
  | 'exercise-inline';

export type CalloutVariant = 'info' | 'tip' | 'example' | 'warning' | 'summary';

export interface ContentBlock {
  type: ContentBlockType;
  src?: string;
  alt?: string;
  level?: 2 | 3 | 4;
  text?: string;
  items?: string[];
  headers?: string[];
  rows?: string[][];
  variant?: CalloutVariant;
  label?: string;
  content?: ContentBlock[];
}

export interface SubSection {
  id: string;
  title: string;
  content: ContentBlock[];
}

export interface Section {
  id: string;
  title: string;
  content: ContentBlock[];
  subsections: SubSection[];
}

export interface LearningObjective {
  text: string;
  category?: 'knowledge' | 'skill' | 'attitude';
}

export interface Project {
  id: string;
  chapterId: number;
  title: string;
  description: string;
  deliverables: string[];
  evaluationCriteria?: string[];
  estimatedHours?: number;
}

export interface GlossaryTerm {
  term: string;
  definition: string;
  chapterId: number;
  relatedTerms?: string[];
}

export type ReferenceType = 'book' | 'article' | 'website' | 'video' | 'report';

export interface Reference {
  id: string;
  title: string;
  author?: string;
  year?: number;
  type: ReferenceType;
  url?: string;
  chapterId: number;
}

// Worksheet field types
export type FieldType =
  | 'text'
  | 'textarea'
  | 'checkbox'
  | 'radio'
  | 'number'
  | 'date'
  | 'rating'
  | 'table-rows'
  | 'derived'
  | 'evidence'
  | 'decision-record';

export type WorksheetCategory = 'core' | 'advanced' | 'optional';

export interface FieldOption {
  value: string;
  label: string;
}

export interface TableColumn {
  key: string;
  label: string;
  inputType: 'text' | 'number' | 'textarea' | 'date' | 'rating' | 'derived';
  formula?: string;
  width?: string;
}

export interface WorksheetField {
  id: string;
  type: FieldType;
  label: string;
  hint?: string;
  required?: boolean;
  placeholder?: string;
  options?: FieldOption[];
  columns?: TableColumn[];
  initialRows?: Record<string, string | number>[];
  min?: number;
  max?: number;
  rows?: number;
  maxLength?: number;
  linkedWorksheetId?: string;
  evidencePrompt?: string;
  decisionFields?: {
    decision: string;
    rationale: string;
    reviewDate: string;
  };
  conditional?: {
    fieldId: string;
    value: string | boolean;
  };
}

export interface RepeatableGroup {
  id: string;
  label: string;
  addLabel: string;
  minItems?: number;
  maxItems?: number;
  fields: WorksheetField[];
}

export interface Worksheet {
  id: string;
  chapterId: number;
  sequenceInChapter: number;
  title: string;
  description?: string;
  objective?: string;
  category: WorksheetCategory;
  estimatedMinutes?: number;
  fields: WorksheetField[];
  instructions?: Section[];
  repeatableGroups?: RepeatableGroup[];
  relatedWorksheetIds?: string[];
  relatedSectionId?: string;
  isIntegratedReview?: boolean;
  integratedChapterIds?: number[];
}

export interface Chapter {
  id: number;
  slug: string;
  title: string;
  subtitle?: string;
  description: string;
  learningObjectives: LearningObjective[];
  sections: Section[];
  project?: Project;
  worksheets: Worksheet[];
  glossaryTerms: GlossaryTerm[];
  references: Reference[];
  estimatedReadMinutes?: number;
  prevChapterSlug?: string;
  nextChapterSlug?: string;
}

export interface ChapterMeta {
  id: number;
  slug: string;
  title: string;
  subtitle?: string;
  description: string;
  worksheetCount: number;
  coreWorksheetCount: number;
  estimatedReadMinutes?: number;
}

export interface WorksheetMeta {
  id: string;
  chapterId: number;
  chapterSlug: string;
  title: string;
  category: WorksheetCategory;
  estimatedMinutes?: number;
}

export interface ContentManifest {
  generatedAt: string;
  contentVersion: string;
  titlePageContent: {
    book: string;
    workbook: string;
  };
  chapters: ChapterMeta[];
  worksheets: WorksheetMeta[];
  stats: {
    totalChapters: number;
    totalWorksheets: number;
    coreWorksheets: number;
    advancedWorksheets: number;
    optionalWorksheets: number;
    totalGlossaryTerms: number;
    totalReferences: number;
  };
}

// Inventory for source-to-website traceability
export interface InventoryChapterEntry {
  chapterId: number;
  title: string;
  sectionCount: number;
  subsectionCount: number;
  objectiveCount: number;
  tableCount: number;
  imageCount: number;
  glossaryTermCount: number;
  referenceCount: number;
  worksheetIds: string[];
  projectId?: string;
  status: 'mapped' | 'partial' | 'missing';
  notes?: string;
}

export interface InventoryWorksheetEntry {
  id: string;
  chapterId: number;
  title: string;
  category: WorksheetCategory;
  fieldCount: number;
  hasTableRows: boolean;
  hasRepeatableGroups: boolean;
  linkedWorksheetIds: string[];
  status: 'mapped' | 'partial' | 'missing';
  notes?: string;
}

export interface ContentInventory {
  generatedAt: string;
  chapters: InventoryChapterEntry[];
  worksheets: InventoryWorksheetEntry[];
  unmappedItems: { type: string; description: string; reason?: string }[];
}

// Search document types
export type SearchDocumentType = 'chapter' | 'section' | 'worksheet' | 'glossary';

export interface SearchDocument {
  id: string;
  type: SearchDocumentType;
  title: string;
  body: string;
  chapterId?: number;
  chapterSlug?: string;
  url: string;
}
