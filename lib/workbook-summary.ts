import type { WorksheetStatus } from './db';
import { learningStations } from './learning-route';
import type { WorksheetMeta } from './types';

export type WorksheetState = 'new' | 'started' | 'complete';
export type WorkbookStatusFilter = 'all' | WorksheetState;

export interface WorkbookTotals {
  total: number;
  completed: number;
  inProgress: number;
  notStarted: number;
  remaining: number;
}

export interface WorkbookStageSummary {
  station: (typeof learningStations)[number];
  totals: WorkbookTotals;
}

export interface WorkbookSummary {
  statusesById: Map<string, WorksheetStatus>;
  totals: WorkbookTotals;
  stages: WorkbookStageSummary[];
  resume: { worksheet: WorksheetMeta; href: string; state: 'new' | 'started' } | null;
}

/** An existing, unfinished status records a start, even before an answer is filled. */
export function worksheetState(status?: WorksheetStatus | null): WorksheetState {
  return !status ? 'new' : status.isComplete ? 'complete' : 'started';
}

export function normalizeWorkbookStatusFilter(value?: string | null): WorkbookStatusFilter {
  return value === 'new' || value === 'started' || value === 'complete' ? value : 'all';
}

const updatedAt = (status: WorksheetStatus) =>
  Number.isFinite(status.lastUpdatedAt) ? status.lastUpdatedAt : Number.NEGATIVE_INFINITY;

function countWorksheets(worksheets: readonly WorksheetMeta[], statuses: ReadonlyMap<string, WorksheetStatus>): WorkbookTotals {
  let completed = 0;
  let inProgress = 0;
  for (const worksheet of worksheets) {
    const state = worksheetState(statuses.get(worksheet.id));
    if (state === 'complete') completed += 1;
    if (state === 'started') inProgress += 1;
  }
  return {
    total: worksheets.length,
    completed,
    inProgress,
    notStarted: worksheets.length - completed - inProgress,
    remaining: worksheets.length - completed,
  };
}

/** Pass the full current workbook, before view filters, to keep progress and continuation stable. */
export function buildWorkbookSummary({ worksheets, worksheetStatuses }: {
  worksheets: readonly WorksheetMeta[];
  worksheetStatuses: readonly WorksheetStatus[];
}): WorkbookSummary {
  const worksheetsById = new Map<string, WorksheetMeta>();
  for (const worksheet of worksheets) {
    if (!worksheetsById.has(worksheet.id)) worksheetsById.set(worksheet.id, worksheet);
  }
  const currentWorksheets = [...worksheetsById.values()];
  const statusesById = new Map<string, WorksheetStatus>();
  for (const status of worksheetStatuses) {
    if (!worksheetsById.has(status.worksheetId)) continue;
    const previous = statusesById.get(status.worksheetId);
    // Equal timestamps use the last supplied snapshot; a newer undo can reopen an exercise.
    if (!previous || updatedAt(status) >= updatedAt(previous)) statusesById.set(status.worksheetId, status);
  }

  let resumeWorksheet: WorksheetMeta | undefined;
  let latestStartedAt = Number.NEGATIVE_INFINITY;
  for (const worksheet of currentWorksheets) {
    const status = statusesById.get(worksheet.id);
    if (!status || status.isComplete) continue;
    if (!resumeWorksheet || updatedAt(status) > latestStartedAt) {
      resumeWorksheet = worksheet;
      latestStartedAt = updatedAt(status);
    }
  }
  resumeWorksheet ??= currentWorksheets.find(worksheet => !statusesById.get(worksheet.id)?.isComplete);

  return {
    statusesById,
    totals: countWorksheets(currentWorksheets, statusesById),
    stages: learningStations.map(station => ({
      station,
      totals: countWorksheets(currentWorksheets.filter(worksheet => worksheet.chapterId >= station.first && worksheet.chapterId <= station.last), statusesById),
    })),
    resume: resumeWorksheet ? {
      worksheet: resumeWorksheet,
      href: `/workbook/${resumeWorksheet.id}`,
      state: statusesById.has(resumeWorksheet.id) ? 'started' : 'new',
    } : null,
  };
}
