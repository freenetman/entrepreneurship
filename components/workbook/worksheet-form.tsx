'use client';

import { useEffect, useRef, useState } from 'react';
import type { Worksheet, WorksheetField } from '@/lib/types';
import { FieldRenderer, isSourceCell, type FieldValue } from './field-renderers';
import { WorksheetPrompts } from './worksheet-prompts';

type SaveStatus = 'idle' | 'saving' | 'saved' | 'error';
const fa = (value: number) => value.toLocaleString('fa-IR');
const displayLabel = (text: string) => text.replace(/[0-9]/g, (digit) => '۰۱۲۳۴۵۶۷۸۹'[Number(digit)]);
const groupedTypes = new Set(['table-rows', 'checkbox', 'radio', 'rating']);

function hasAnswer(value: unknown): boolean {
  if (typeof value === 'string') return value.trim() !== '';
  if (typeof value === 'number') return Number.isFinite(value);
  if (Array.isArray(value)) return value.some(hasAnswer);
  if (value && typeof value === 'object') return Object.values(value).some(hasAnswer);
  return false;
}

function answerProgress(worksheet: Worksheet, values: Map<string, FieldValue>) {
  let answered = 0;
  let total = 0;
  for (const field of worksheet.fields) {
    const value = values.get(field.id);
    if (field.type === 'table-rows') {
      const rows = (value as Record<string, string | number>[] | undefined) ?? field.initialRows ?? [];
      for (const row of rows) {
        for (const column of field.columns ?? []) {
          const cell = row[column.key] ?? '';
          if (isSourceCell(field, column.key, cell)) continue;
          total++;
          if (hasAnswer(cell)) answered++;
        }
      }
    } else {
      total++;
      if (hasAnswer(value)) answered++;
    }
  }
  for (const group of worksheet.repeatableGroups ?? []) {
    const rows = (values.get(group.id) as Record<string, string | number>[] | undefined) ?? [{}];
    for (const row of rows) {
      total += group.fields.length;
      answered += group.fields.filter((field) => hasAnswer(row[field.id])).length;
    }
  }
  return { answered, total, percent: total ? Math.round(answered / total * 100) : 0 };
}

function FieldLabel({ field, id }: { field: WorksheetField; id: string }) {
  const content = <>{displayLabel(field.label)}{field.required && <span className="ms-2 text-sm font-normal text-muted-foreground">(ضروری)</span>}</>;
  return groupedTypes.has(field.type)
    ? <h3 id={`${id}-label`} className="text-base font-semibold leading-8 text-foreground">{content}</h3>
    : <label id={`${id}-label`} htmlFor={id} className="block text-base font-semibold leading-8 text-foreground">{content}</label>;
}

// A new worksheet gets its own state and queue; pending writes keep their original keys.
export function WorksheetForm({ worksheet }: { worksheet: Worksheet }) {
  return <WorksheetAnswers key={worksheet.id} worksheet={worksheet} />;
}

function WorksheetAnswers({ worksheet }: { worksheet: Worksheet }) {
  const [values, setValues] = useState<Map<string, FieldValue>>(new Map());
  const [isComplete, setIsComplete] = useState(false);
  const [saveStatus, setSaveStatus] = useState<SaveStatus>('idle');
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [loadAttempt, setLoadAttempt] = useState(0);
  const [isClearing, setIsClearing] = useState(false);
  const [isCompleting, setIsCompleting] = useState(false);
  const [clearStatus, setClearStatus] = useState<'idle' | 'clearing' | 'cleared'>('idle');
  const [actionError, setActionError] = useState('');
  const operationInProgress = useRef(false);
  const writes = useRef<Promise<void>>(Promise.resolve());
  const unsavedFields = useRef(new Map<string, FieldValue>());
  const busy = isClearing || isCompleting;
  const progress = answerProgress(worksheet, values);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setLoadError(false);
    const load = async () => {
      try {
        const { getWorksheetAnswers, getWorksheetStatus, markWorksheetStarted } = await import('@/lib/db');
        const [answers, status] = await Promise.all([
          getWorksheetAnswers(worksheet.id),
          getWorksheetStatus(worksheet.id),
        ]);
        if (!active) return;
        const map = new Map<string, FieldValue>();
        answers.forEach((answer, fieldId) => map.set(fieldId, answer.value));
        setValues(map);
        setIsComplete(Boolean(status?.isComplete));
        setSaveStatus(map.size ? 'saved' : 'idle');
        await markWorksheetStarted(worksheet.id);
      } catch {
        if (active) setLoadError(true);
      } finally {
        if (active) setLoading(false);
      }
    };
    load();
    return () => { active = false; };
  }, [worksheet.id, loadAttempt]);

  // Queue every change immediately: edits to separate fields cannot cancel each other.
  const queueSave = (entries: [string, FieldValue][]) => {
    setSaveStatus('saving');
    entries.forEach(([fieldId, value]) => unsavedFields.current.set(fieldId, value));
    const write = writes.current.catch(() => {}).then(async () => {
      const { saveAnswer } = await import('@/lib/db');
      for (const [fieldId, value] of entries) {
        await saveAnswer(worksheet.id, fieldId, value);
        if (unsavedFields.current.get(fieldId) === value) unsavedFields.current.delete(fieldId);
      }
    });
    writes.current = write;
    write.then(() => {
      if (writes.current === write) setSaveStatus(unsavedFields.current.size ? 'error' : 'saved');
    }, () => {
      if (writes.current === write) setSaveStatus('error');
    });
  };

  const handleChange = (fieldId: string, value: FieldValue) => {
    if (operationInProgress.current) return;
    setClearStatus('idle');
    setActionError('');
    setValues((previous) => new Map(previous).set(fieldId, value));
    queueSave([[fieldId, value]]);
  };

  const handleMarkComplete = async () => {
    if (operationInProgress.current) return;
    operationInProgress.current = true;
    setIsCompleting(true);
    setActionError('');
    try {
      await writes.current;
      if (unsavedFields.current.size) throw new Error('Unsaved answers');
      const { markWorksheetComplete } = await import('@/lib/db');
      await markWorksheetComplete(worksheet.id, progress.percent);
      setIsComplete(true);
    } catch {
      setActionError('ذخیره‌سازی کامل نشد. ابتدا ذخیره پاسخ‌ها را دوباره امتحان کنید.');
    } finally {
      operationInProgress.current = false;
      setIsCompleting(false);
    }
  };

  const handleClear = async () => {
    if (operationInProgress.current || !confirm('آیا مطمئن هستید؟ تمام پاسخ‌های این برگه پاک خواهد شد.')) return;
    operationInProgress.current = true;
    setIsClearing(true);
    setClearStatus('clearing');
    setActionError('');
    try {
      await writes.current.catch(() => {});
      const { clearWorksheetAnswers } = await import('@/lib/db');
      await clearWorksheetAnswers(worksheet.id);
      writes.current = Promise.resolve();
      unsavedFields.current.clear();
      setValues(new Map());
      setIsComplete(false);
      setSaveStatus('idle');
      setClearStatus('cleared');
    } catch {
      setClearStatus('idle');
      setActionError('پاسخ‌ها پاک نشدند. دوباره امتحان کنید.');
    } finally {
      operationInProgress.current = false;
      setIsClearing(false);
    }
  };

  if (loading) return <WorksheetPrompts worksheet={worksheet} />;
  if (loadError) return (
    <div className="rounded-xl border border-border bg-secondary/40 p-4">
      <p role="alert" className="text-base leading-8 text-foreground">پاسخ‌های ذخیره‌شده باز نشدند. برای ادامه، بارگذاری را دوباره امتحان کنید.</p>
      <button type="button" onClick={() => setLoadAttempt((attempt) => attempt + 1)} className="mt-3 min-h-11 rounded-lg border border-primary px-4 py-2 text-sm font-medium text-primary">
        بارگذاری دوباره پاسخ‌ها
      </button>
    </div>
  );

  return (
    <div className="min-w-0 space-y-8" data-worksheet-form>
      <div className="rounded-2xl border border-border bg-secondary/40 p-4 sm:p-5">
        <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-2">
          <p className="text-base font-semibold text-foreground">پیشرفت پاسخ‌ها</p>
          <p className="text-sm text-muted-foreground" data-answer-count data-answered={progress.answered} data-total={progress.total}>
            {fa(progress.answered)} از {fa(progress.total)} خانه‌ی پاسخ
          </p>
        </div>
        <div
          role="progressbar"
          aria-label="پیشرفت پاسخ‌ها"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={progress.percent}
          aria-valuetext={`${fa(progress.answered)} از ${fa(progress.total)} خانه‌ی پاسخ`}
          className="my-3 h-2 overflow-hidden rounded-full bg-border"
        >
          <div className="h-full rounded-full bg-primary" style={{ width: `${progress.percent}%` }} />
        </div>
        <p role="status" aria-live="polite" aria-atomic="true" className="text-sm leading-7 text-muted-foreground">
          {saveStatus === 'error' ? 'پاسخ‌ها ذخیره نشدند. صفحه را باز نگه دارید و دوباره تلاش کنید.' : saveStatus === 'saving' ? 'در حال ذخیره...' : saveStatus === 'saved' ? 'ذخیره شد ✓' : 'پاسخ‌ها هنگام نوشتن، خودکار روی همین مرورگر ذخیره می‌شوند.'}
        </p>
        {saveStatus === 'error' && (
          <button type="button" onClick={() => queueSave([...values])} disabled={busy} className="mt-3 min-h-11 rounded-lg border border-primary px-4 py-2 text-sm font-medium text-primary disabled:opacity-60">
            تلاش دوباره برای ذخیره
          </button>
        )}
        {worksheet.fields.length > 1 && (
          <nav aria-label="بخش‌های پاسخ" className="mt-4 flex flex-wrap gap-2 border-t border-border pt-3">
            {worksheet.fields.map((field) => (
              <a key={field.id} href={`#answer-${worksheet.id}-${field.id}`} className="inline-flex min-h-11 items-center rounded-lg border border-border bg-card px-3 py-2 text-sm font-medium text-primary hover:bg-secondary">
                {displayLabel(field.label)}
              </a>
            ))}
          </nav>
        )}
      </div>

      {isComplete && (
        <p role="status" className="rounded-xl border border-green-200 bg-green-50 px-4 py-3 text-sm leading-7 text-green-800 dark:border-green-800 dark:bg-green-950/30 dark:text-green-300">
          ✓ این تمرین را تکمیل‌شده علامت زده‌اید. همچنان می‌توانید پاسخ‌ها را ویرایش کنید.
        </p>
      )}
      {clearStatus !== 'idle' && (
        <p role="status" className="text-sm text-muted-foreground">
          {clearStatus === 'clearing' ? 'در حال پاک کردن پاسخ‌ها...' : 'پاسخ‌ها پاک شد ✓'}
        </p>
      )}

      {worksheet.fields.map((field) => {
        const id = `${worksheet.id}-${field.id}`;
        return (
          <section key={field.id} id={`answer-${id}`} aria-labelledby={`${id}-label`} className="min-w-0 space-y-3">
            <FieldLabel field={field} id={id} />
            {field.hint && <p id={`${id}-hint`} className="text-sm leading-7 text-muted-foreground">{field.hint}</p>}
            <FieldRenderer
              field={field}
              controlId={id}
              labelledBy={`${id}-label`}
              describedBy={field.hint ? `${id}-hint` : undefined}
              value={values.get(field.id)}
              onChange={(value) => handleChange(field.id, value)}
              disabled={busy}
            />
          </section>
        );
      })}

      {worksheet.repeatableGroups?.map((group) => {
        const groupValues = (values.get(group.id) as Record<string, string | number>[] | undefined) ?? [{}];
        const groupId = `${worksheet.id}-${group.id}`;
        return (
          <section key={group.id} aria-labelledby={`${groupId}-label`} className="min-w-0 space-y-4 border-t border-border pt-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h3 id={`${groupId}-label`} className="text-base font-semibold text-foreground">{group.label}</h3>
              <button type="button" onClick={() => handleChange(group.id, [...groupValues, {}])} disabled={busy || (group.maxItems !== undefined && groupValues.length >= group.maxItems)} className="worksheet-add-row">
                + {group.addLabel}
              </button>
            </div>
            {groupValues.map((rowValues, rowIndex) => (
              <div key={rowIndex} className="min-w-0 space-y-4 rounded-xl border border-border bg-card p-3 sm:p-4">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-sm text-muted-foreground">مورد {fa(rowIndex + 1)}</p>
                  {groupValues.length > (group.minItems ?? 1) && (
                    <button
                      type="button"
                      onClick={() => {
                        if (hasAnswer(rowValues) && !confirm(`مورد ${fa(rowIndex + 1)} و پاسخ‌های آن حذف شود؟`)) return;
                        handleChange(group.id, groupValues.filter((_, index) => index !== rowIndex));
                      }}
                      disabled={busy}
                      aria-label={`حذف مورد ${fa(rowIndex + 1)} از ${group.label}`}
                      className="worksheet-remove-row"
                    >حذف مورد</button>
                  )}
                </div>
                {group.fields.map((field) => {
                  const id = `${groupId}-${rowIndex}-${field.id}`;
                  return (
                    <div key={field.id} className="min-w-0 space-y-2">
                      <FieldLabel field={field} id={id} />
                      {field.hint && <p id={`${id}-hint`} className="text-sm leading-7 text-muted-foreground">{field.hint}</p>}
                      <FieldRenderer
                        field={field}
                        controlId={id}
                        labelledBy={`${id}-label`}
                        describedBy={field.hint ? `${id}-hint` : undefined}
                        value={rowValues[field.id] as FieldValue}
                        onChange={(value) => handleChange(group.id, groupValues.map((row, index) => index === rowIndex ? { ...row, [field.id]: value } : row) as FieldValue)}
                        disabled={busy}
                      />
                    </div>
                  );
                })}
              </div>
            ))}
          </section>
        );
      })}

      {actionError && <p role="alert" className="text-sm leading-7 text-red-700 dark:text-red-300">{actionError}</p>}
      <div className="flex flex-col gap-3 border-t border-border pt-6 sm:flex-row sm:flex-wrap sm:items-center">
        {!isComplete && (
          <button
            type="button"
            onClick={handleMarkComplete}
            disabled={busy}
            className="min-h-12 rounded-xl bg-primary px-5 py-3 text-sm font-semibold leading-7 text-primary-foreground transition-opacity hover:opacity-90 disabled:opacity-60"
          >
            {isCompleting ? 'در حال ثبت تکمیل...' : 'علامت‌گذاری به عنوان تکمیل‌شده'}
          </button>
        )}
        <button
          type="button"
          onClick={handleClear}
          disabled={busy}
          className="min-h-12 rounded-xl border border-border px-5 py-3 text-sm leading-7 text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground disabled:opacity-60"
        >
          پاک کردن پاسخ‌ها
        </button>
      </div>
    </div>
  );
}
