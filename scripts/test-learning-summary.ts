import assert from 'node:assert/strict';
import { buildLearningSummary, type LearningChapterMeta } from '../lib/learning-summary';
import type { ReadingProgress, WorksheetStatus } from '../lib/db';

const chapters: LearningChapterMeta[] = [
  {
    id: 1, slug: 'chapter-01', title: 'فصل اول', description: '', worksheetCount: 2, coreWorksheetCount: 2,
    readingUnits: [
      { id: 'a1', title: 'شروع', sectionIds: ['a1', 'a2'], anchorIds: ['a1', 'a2', 'a2-sub'] },
      { id: 'a3', title: 'تصمیم', sectionIds: ['a3'], anchorIds: ['a3'] },
    ],
    worksheetIds: ['W-01-01', 'W-01-02'],
  },
  {
    id: 2, slug: 'chapter-02', title: 'فصل دوم', description: '', worksheetCount: 3, coreWorksheetCount: 3,
    readingUnits: [
      { id: 'b1', title: 'فرصت', sectionIds: ['b1'], anchorIds: ['b1', 'b1-sub'] },
      { id: 'b2', title: 'آزمون', sectionIds: ['b2'], anchorIds: ['b2'] },
    ],
    worksheetIds: ['W-02-01', 'W-02-02', 'W-02-03'],
  },
];

const reading = (chapterId: number, visitedSectionIds: string[], lastSectionId = visitedSectionIds.at(-1) ?? ''): ReadingProgress => ({
  chapterId, visitedSectionIds, lastSectionId,
  // Deliberately stale imported counters: current source identities determine completion.
  totalSections: 1, percentComplete: 100, startedAt: 10, lastVisitedAt: 20,
});
const worksheet = (worksheetId: string, isComplete: boolean, lastUpdatedAt = 20): WorksheetStatus => ({
  worksheetId, isComplete, percentFilled: isComplete ? 100 : 50, startedAt: 10, lastUpdatedAt,
});

const empty = buildLearningSummary({ chapters, readingProgresses: [], worksheetStatuses: [] });
assert.deepEqual(empty.reading, { completed: 0, total: 4, remaining: 4, completedChapters: 0, startedChapters: 0 });
assert.deepEqual(empty.exercises, { completed: 0, total: 5, remaining: 5, inProgress: 0, notStarted: 5 });
assert.equal(empty.resume?.chapter.id, 1);
assert.equal(empty.resume?.hasHistory, false);

const partial = buildLearningSummary({ chapters, readingProgresses: [reading(1, ['a1', 'a1', 'ghost'])], worksheetStatuses: [] });
assert.equal(partial.reading.completed, 0, 'One source section must not complete a multi-section reading unit');
assert.equal(partial.reading.remaining, 4);

const mixed = buildLearningSummary({
  chapters,
  readingProgresses: [reading(1, ['a1', 'a1', 'a2', 'ghost'], 'a3'), reading(99, ['unknown'])],
  worksheetStatuses: [worksheet('W-01-01', true), worksheet('W-01-02', false), worksheet('W-01-99', true), worksheet('W-99-01', true)],
});
assert.equal(mixed.reading.completed, 1, 'Only wholly completed current units count, once each');
assert.equal(mixed.reading.remaining, 3);
assert.equal(mixed.reading.completedChapters, 0);
assert.deepEqual(mixed.exercises, { completed: 1, total: 5, remaining: 4, inProgress: 1, notStarted: 3 });
assert.deepEqual(mixed.chapters[0].reading, { completed: 1, total: 2, remaining: 1 });
assert.deepEqual(mixed.chapters[1].exercises, { completed: 0, total: 3, remaining: 3, inProgress: 0, notStarted: 3 });

const recent = buildLearningSummary({
  chapters, readingProgresses: [], worksheetStatuses: [],
  recentLocation: { chapterId: 2, anchor: 'b1-sub', updatedAt: 30 },
});
assert.equal(recent.resume?.href, '/course/chapter-02#b1-sub');
assert.equal(recent.resume?.unitTitle, 'فرصت');
assert.equal(recent.resume?.hasHistory, true);
assert.equal(recent.reading.completed, 0, 'A saved reading position records navigation, never completion');

const staleCursor = buildLearningSummary({
  chapters, readingProgresses: [reading(1, ['a1', 'a2'], 'a3')], worksheetStatuses: [],
  recentLocation: { chapterId: 2, anchor: 'removed-section', updatedAt: 999 },
  locations: { 1: 'a2-sub', 2: 'also-removed' },
});
assert.equal(staleCursor.resume?.href, '/course/chapter-01#a2-sub', 'Discard invalid recent anchors and retain a valid legacy chapter location');

const complete = buildLearningSummary({
  chapters,
  readingProgresses: chapters.map(chapter => reading(chapter.id, chapter.readingUnits.flatMap(unit => unit.sectionIds))),
  worksheetStatuses: chapters.flatMap(chapter => chapter.worksheetIds.map(id => worksheet(id, true))),
});
assert.deepEqual(complete.reading, { completed: 4, total: 4, remaining: 0, completedChapters: 2, startedChapters: 2 });
assert.deepEqual(complete.exercises, { completed: 5, total: 5, remaining: 0, inProgress: 0, notStarted: 0 });
assert.ok(complete.chapters.every(chapter => chapter.reading.remaining === 0 && chapter.exercises.remaining === 0));
assert.equal(complete.resume, null, 'A complete course must not invent unfinished reading');
assert.equal(complete.practice, null, 'Complete exercises must not produce an unfinished exercise destination');

const correctedStatus = buildLearningSummary({
  chapters, readingProgresses: [],
  worksheetStatuses: [worksheet('W-01-01', true, 30), worksheet('W-01-01', false, 40)],
});
assert.equal(correctedStatus.exercises.completed, 0, 'The latest state of an exercise wins without double-counting');
assert.equal(correctedStatus.exercises.inProgress, 1);

const snapshot = JSON.stringify(chapters);
buildLearningSummary({ chapters, readingProgresses: [], worksheetStatuses: [] });
assert.equal(JSON.stringify(chapters), snapshot, 'Summary calculation must not alter source chapter identities');
console.log('PASS learning summary: explicit reading-unit completion, independent exercise counts, stale IDs, saved continuation and complete/empty states');
