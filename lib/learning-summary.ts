import type { ReadingProgress, WorksheetStatus } from './db';
import type { ChapterMeta } from './types';
import type { SavedReadingLocation } from './reading-location';

export interface LearningChapterMeta extends ChapterMeta {
  readingUnits: { id: string; title: string; sectionIds: string[]; anchorIds: string[] }[];
  worksheetIds: string[];
}

interface ReadingCounts { completed: number; total: number; remaining: number; }
interface ExerciseCounts extends ReadingCounts { inProgress: number; notStarted: number; }

export interface ChapterLearningSummary {
  chapter: LearningChapterMeta;
  reading: ReadingCounts;
  exercises: ExerciseCounts;
  readingHref: string;
  practiceHref: string;
  hasReadingHistory: boolean;
}

interface SummaryInput {
  chapters: LearningChapterMeta[];
  readingProgresses: ReadingProgress[];
  worksheetStatuses: WorksheetStatus[];
  locations?: Record<number, string>;
  recentLocation?: SavedReadingLocation | null;
}

const validAnchor = (chapter: LearningChapterMeta, anchor?: string) =>
  anchor && chapter.readingUnits.some(unit => unit.anchorIds.includes(anchor)) ? anchor : undefined;
const chapterHref = (chapter: LearningChapterMeta, anchor?: string) =>
  `/course/${chapter.slug}${anchor ? '#' + encodeURIComponent(anchor) : ''}`;

/** Count current course units and exercise IDs, never stale imported percentages. */
export function buildLearningSummary({ chapters, readingProgresses, worksheetStatuses, locations = {}, recentLocation = null }: SummaryInput) {
  const progressByChapter = new Map<number, ReadingProgress>();
  for (const progress of readingProgresses) {
    const previous = progressByChapter.get(progress.chapterId);
    if (!previous || progress.lastVisitedAt >= previous.lastVisitedAt) progressByChapter.set(progress.chapterId, progress);
  }
  const statuses = new Map<string, WorksheetStatus>();
  for (const status of worksheetStatuses) {
    const previous = statuses.get(status.worksheetId);
    if (!previous || status.lastUpdatedAt >= previous.lastUpdatedAt) statuses.set(status.worksheetId, status);
  }

  const rows: ChapterLearningSummary[] = chapters.map(chapter => {
    const progress = progressByChapter.get(chapter.id);
    const visited = new Set(progress?.visitedSectionIds ?? []);
    const completeUnits = chapter.readingUnits.filter(unit => unit.sectionIds.length > 0 && unit.sectionIds.every(id => visited.has(id)));
    const firstUnfinished = chapter.readingUnits.find(unit => !completeUnits.includes(unit));
    const savedAnchor = validAnchor(chapter, locations[chapter.id]);
    const progressAnchor = validAnchor(chapter, progress?.lastSectionId);
    const progressUnit = chapter.readingUnits.find(unit => progressAnchor && unit.anchorIds.includes(progressAnchor));
    const readingAnchor = savedAnchor ?? (progressUnit && !completeUnits.includes(progressUnit) ? progressAnchor : undefined) ?? firstUnfinished?.id;
    const currentStatuses = [...new Set(chapter.worksheetIds)].map(id => statuses.get(id)).filter((status): status is WorksheetStatus => !!status);
    const done = currentStatuses.filter(status => status.isComplete).length;
    const inProgress = currentStatuses.filter(status => !status.isComplete).length;
    const exerciseTotal = new Set(chapter.worksheetIds).size;
    const pending = currentStatuses.filter(status => !status.isComplete).sort((a, b) => b.lastUpdatedAt - a.lastUpdatedAt)[0];
    const nextExerciseId = pending?.worksheetId ?? chapter.worksheetIds.find(id => !statuses.get(id)?.isComplete);
    return {
      chapter,
      reading: { completed: completeUnits.length, total: chapter.readingUnits.length, remaining: chapter.readingUnits.length - completeUnits.length },
      exercises: { completed: done, total: exerciseTotal, remaining: exerciseTotal - done, inProgress, notStarted: exerciseTotal - done - inProgress },
      readingHref: chapterHref(chapter, readingAnchor),
      practiceHref: nextExerciseId ? `/workbook/${nextExerciseId}` : `/workbook?chapter=${chapter.id}`,
      hasReadingHistory: !!savedAnchor || chapter.readingUnits.some(unit => unit.sectionIds.some(id => visited.has(id))),
    };
  });
  const reading = rows.reduce((total, row) => ({
    completed: total.completed + row.reading.completed,
    total: total.total + row.reading.total,
    remaining: total.remaining + row.reading.remaining,
    completedChapters: total.completedChapters + Number(row.reading.total > 0 && row.reading.remaining === 0),
    startedChapters: total.startedChapters + Number(row.hasReadingHistory),
  }), { completed: 0, total: 0, remaining: 0, completedChapters: 0, startedChapters: 0 });
  const exercises = rows.reduce((total, row) => ({
    completed: total.completed + row.exercises.completed,
    total: total.total + row.exercises.total,
    remaining: total.remaining + row.exercises.remaining,
    inProgress: total.inProgress + row.exercises.inProgress,
    notStarted: total.notStarted + row.exercises.notStarted,
  }), { completed: 0, total: 0, remaining: 0, inProgress: 0, notStarted: 0 });

  const recentRow = recentLocation ? rows.find(row => row.chapter.id === recentLocation.chapterId && validAnchor(row.chapter, recentLocation.anchor)) : undefined;
  const unfinished = rows.filter(row => row.reading.remaining > 0);
  const lastProgressRow = [...unfinished].filter(row => row.hasReadingHistory && progressByChapter.has(row.chapter.id))
    .sort((a, b) => (progressByChapter.get(b.chapter.id)?.lastVisitedAt ?? 0) - (progressByChapter.get(a.chapter.id)?.lastVisitedAt ?? 0))[0];
  const resumeRow = recentRow?.reading.remaining ? recentRow :
    (recentRow ? unfinished.find(row => row.chapter.id > recentRow.chapter.id) : undefined) ??
    lastProgressRow ?? unfinished.find(row => row.hasReadingHistory) ?? unfinished[0];
  const recentAnchor = resumeRow && resumeRow === recentRow ? validAnchor(resumeRow.chapter, recentLocation?.anchor) : undefined;
  const resumeHref = resumeRow ? (recentAnchor ? chapterHref(resumeRow.chapter, recentAnchor) : resumeRow.readingHref) : undefined;
  const resumeUnit = resumeRow?.chapter.readingUnits.find(unit => unit.anchorIds.some(anchor => resumeHref?.endsWith('#' + encodeURIComponent(anchor))));

  const currentWorksheetIds = new Set(chapters.flatMap(chapter => chapter.worksheetIds));
  const pendingExercise = [...statuses.values()].filter(status => currentWorksheetIds.has(status.worksheetId) && !status.isComplete)
    .sort((a, b) => b.lastUpdatedAt - a.lastUpdatedAt)[0];
  const practiceRow = pendingExercise ? rows.find(row => row.chapter.worksheetIds.includes(pendingExercise.worksheetId)) :
    (resumeRow?.exercises.remaining ? resumeRow : rows.find(row => row.exercises.remaining > 0));

  return {
    chapters: rows, reading, exercises,
    resume: resumeRow && resumeHref ? { chapter: resumeRow.chapter, href: resumeHref, unitTitle: resumeUnit?.title ?? '', hasHistory: resumeRow.hasReadingHistory || resumeRow === recentRow } : null,
    practice: practiceRow ? { href: pendingExercise ? `/workbook/${pendingExercise.worksheetId}` : practiceRow.practiceHref, title: practiceRow.chapter.title } : null,
  };
}
