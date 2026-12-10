import assert from 'node:assert/strict';
import type { WorksheetStatus } from '../lib/db';
import { learningStations } from '../lib/learning-route';
import type { WorksheetMeta } from '../lib/types';
import { buildWorkbookSummary, normalizeWorkbookStatusFilter, worksheetState } from '../lib/workbook-summary';

const worksheet = (chapterId: number, number = 1): WorksheetMeta => ({
  id: `W-${String(chapterId).padStart(2, '0')}-${String(number).padStart(2, '0')}`,
  chapterId,
  chapterSlug: `chapter-${String(chapterId).padStart(2, '0')}`,
  title: `تمرین ${chapterId}.${number}`,
  category: 'core',
});
const worksheets = [worksheet(1), worksheet(4), worksheet(5), worksheet(8), worksheet(9), worksheet(12), worksheet(13), worksheet(16)];
const status = (worksheetId: string, isComplete: boolean, lastUpdatedAt = 20): WorksheetStatus => ({
  worksheetId, isComplete, lastUpdatedAt, startedAt: 10,
  // Filled fields do not substitute for the learner's explicit completion choice.
  percentFilled: isComplete ? 0 : 100,
});

const fresh = buildWorkbookSummary({ worksheets, worksheetStatuses: [] });
assert.deepEqual(fresh.totals, { total: 8, completed: 0, inProgress: 0, notStarted: 8, remaining: 8 });
assert.equal(fresh.statusesById.size, 0);
assert.equal(fresh.resume?.worksheet.id, 'W-01-01');
assert.equal(fresh.resume?.href, '/workbook/W-01-01');
assert.equal(fresh.resume?.state, 'new');
assert.deepEqual(fresh.stages.map(stage => stage.station.id), learningStations.map(station => station.id));
assert.ok(fresh.stages.every(stage => stage.totals.total === 2), 'Stage ranges include their first and last chapters');

const mixedStatuses = [
  status('W-01-01', true),
  status('W-04-01', false, 40),
  status('W-05-01', false, 30),
  status('W-08-01', true),
  status('W-09-01', true),
  status('W-16-01', false, 50),
  status('W-01-99', false, 999),
  status('W-99-01', true, 999),
];
const mixed = buildWorkbookSummary({ worksheets, worksheetStatuses: mixedStatuses });
assert.deepEqual(mixed.totals, { total: 8, completed: 3, inProgress: 3, notStarted: 2, remaining: 5 });
assert.equal(mixed.statusesById.size, 6, 'Saved records for removed or unknown worksheets are excluded');
assert.equal(mixed.statusesById.has('W-01-99'), false);
assert.equal(mixed.resume?.worksheet.id, 'W-16-01', 'Resume the latest unfinished current exercise, ahead of an earlier unstarted exercise');
assert.equal(mixed.resume?.state, 'started');
assert.deepEqual(mixed.stages.map(stage => stage.totals), [
  { total: 2, completed: 1, inProgress: 1, notStarted: 0, remaining: 1 },
  { total: 2, completed: 1, inProgress: 1, notStarted: 0, remaining: 1 },
  { total: 2, completed: 1, inProgress: 0, notStarted: 1, remaining: 1 },
  { total: 2, completed: 0, inProgress: 1, notStarted: 1, remaining: 2 },
]);
for (const field of ['total', 'completed', 'inProgress', 'notStarted', 'remaining'] as const) {
  assert.equal(mixed.stages.reduce((sum, stage) => sum + stage.totals[field], 0), mixed.totals[field]);
}
assert.equal(mixed.totals.remaining, mixed.totals.inProgress + mixed.totals.notStarted);

const duplicates = buildWorkbookSummary({
  worksheets: [...worksheets, worksheets[0]],
  worksheetStatuses: [
    status('W-01-01', false, 40), status('W-01-01', true, 30),
    status('W-04-01', false, 30), status('W-04-01', true, 50),
    status('W-05-01', true, 60), status('W-05-01', false, 60),
  ],
});
assert.deepEqual(duplicates.totals, { total: 8, completed: 1, inProgress: 2, notStarted: 5, remaining: 7 });
assert.equal(duplicates.statusesById.get('W-01-01')?.isComplete, false, 'An older imported complete state cannot replace a newer reopened state');
assert.equal(duplicates.statusesById.get('W-04-01')?.isComplete, true);
assert.equal(duplicates.statusesById.get('W-05-01')?.isComplete, false, 'Equal timestamps resolve to the last supplied snapshot');
assert.equal(duplicates.resume?.worksheet.id, 'W-05-01');

const equalRecency = buildWorkbookSummary({
  worksheets,
  worksheetStatuses: [status('W-16-01', false, 50), status('W-04-01', false, 50)],
});
assert.equal(equalRecency.resume?.worksheet.id, 'W-04-01', 'Equal continuation timestamps follow canonical course order, independent of status input order');

const nextUnstarted = buildWorkbookSummary({
  worksheets,
  worksheetStatuses: [status('W-01-01', true), status('W-04-01', true, 999), status('W-01-99', false, 1000)],
});
assert.equal(nextUnstarted.resume?.worksheet.id, 'W-05-01');
assert.equal(nextUnstarted.resume?.state, 'new');

const complete = buildWorkbookSummary({ worksheets, worksheetStatuses: worksheets.map(item => status(item.id, true)) });
assert.deepEqual(complete.totals, { total: 8, completed: 8, inProgress: 0, notStarted: 0, remaining: 0 });
assert.equal(complete.resume, null, 'A complete workbook has no unfinished exercise destination');
assert.ok(complete.stages.every(stage => stage.totals.remaining === 0));

const empty = buildWorkbookSummary({ worksheets: [], worksheetStatuses: mixedStatuses });
assert.deepEqual(empty.totals, { total: 0, completed: 0, inProgress: 0, notStarted: 0, remaining: 0 });
assert.equal(empty.resume, null);
assert.equal(empty.statusesById.size, 0);
assert.equal(empty.stages.length, 4);
assert.ok(empty.stages.every(stage => stage.totals.total === 0));

const invalidTimestamps = buildWorkbookSummary({
  worksheets,
  worksheetStatuses: [
    status('W-01-01', true, Number.NaN), status('W-01-01', false, 40),
    status('W-04-01', false, Number.POSITIVE_INFINITY), status('W-05-01', false, 30),
  ],
});
assert.equal(invalidTimestamps.statusesById.get('W-01-01')?.isComplete, false);
assert.equal(invalidTimestamps.resume?.worksheet.id, 'W-01-01', 'Invalid recency values cannot outrank genuine timestamps');

assert.equal(worksheetState(undefined), 'new');
assert.equal(worksheetState(null), 'new');
assert.equal(worksheetState({ ...status('W-01-01', false), percentFilled: 0 }), 'started');
assert.equal(worksheetState(status('W-01-01', false)), 'started');
assert.equal(worksheetState(status('W-01-01', true)), 'complete');
for (const value of ['new', 'started', 'complete'] as const) assert.equal(normalizeWorkbookStatusFilter(value), value);
for (const value of [undefined, null, '', 'all', 'unknown', 'completed', 'STARTED']) assert.equal(normalizeWorkbookStatusFilter(value), 'all');

const worksheetsSnapshot = JSON.stringify(worksheets);
const statusSnapshot = JSON.stringify(mixedStatuses);
buildWorkbookSummary({ worksheets, worksheetStatuses: mixedStatuses });
assert.equal(JSON.stringify(worksheets), worksheetsSnapshot);
assert.equal(JSON.stringify(mixedStatuses), statusSnapshot, 'Summary calculation does not reorder or modify saved data');
console.log('PASS workbook summary: current IDs, independent status counts, shared stages, latest-state deduplication and truthful continuation');
