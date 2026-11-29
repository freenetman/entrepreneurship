export function chapterSlug(chapterId: number): string {
  return `chapter-${String(chapterId).padStart(2, '0')}`;
}

export function sectionId(chapterId: number, sectionIndex: number): string {
  return `ch${String(chapterId).padStart(2, '0')}-s${sectionIndex + 1}`;
}

export function subsectionId(chapterId: number, sectionIndex: number, subIndex: number): string {
  return `ch${String(chapterId).padStart(2, '0')}-s${sectionIndex + 1}-${subIndex + 1}`;
}

export function worksheetId(chapterId: number, sequence: number): string {
  return `W-${String(chapterId).padStart(2, '0')}-${String(sequence).padStart(2, '0')}`;
}
