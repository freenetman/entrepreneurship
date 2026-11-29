'use client';

import { useEffect, useRef, useState } from 'react';
import type { Worksheet } from '@/lib/types';
import { FieldRenderer } from './field-renderers';

type FieldValue = string | string[] | number | Record<string, string | number>[];

type SaveStatus = 'idle' | 'saving' | 'saved' | 'error';

export function WorksheetForm({ worksheet }: { worksheet: Worksheet }) {
  const [values, setValues] = useState<Map<string, FieldValue>>(new Map());
  const [isComplete, setIsComplete] = useState(false);
  const [saveStatus, setSaveStatus] = useState<SaveStatus>('idle');
  const [loading, setLoading] = useState(true);
  const [isClearing, setIsClearing] = useState(false);
  const [clearStatus, setClearStatus] = useState<'idle' | 'clearing' | 'cleared'>('idle');
  const clearingRef = useRef(false);
  const writes = useRef<Promise<void>>(Promise.resolve());

  // Load saved answers on mount
  useEffect(() => {
    const load = async () => {
      try {
        const { getWorksheetAnswers, getWorksheetStatus, markWorksheetStarted } = await import('@/lib/db');
        const [answers, status] = await Promise.all([
          getWorksheetAnswers(worksheet.id),
          getWorksheetStatus(worksheet.id),
        ]);
        const map = new Map<string, FieldValue>();
        answers.forEach((a, fieldId) => map.set(fieldId, a.value));
        setValues(map);
        if (status?.isComplete) setIsComplete(true);
        await markWorksheetStarted(worksheet.id);
      } catch {
        setSaveStatus('error');
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [worksheet.id]);

  // Queue every change immediately: edits to separate fields cannot cancel each other.
  const handleChange = (fieldId: string, value: FieldValue) => {
    if (clearingRef.current) return;
    setClearStatus('idle');
    setValues(prev => new Map(prev).set(fieldId, value));
    setSaveStatus('saving');
    const write = writes.current.catch(() => {}).then(async () => {
      const { saveAnswer } = await import('@/lib/db');
      await saveAnswer(worksheet.id, fieldId, value);
    });
    writes.current = write;
    write.then(() => {
      if (writes.current === write) setSaveStatus('saved');
    }, () => setSaveStatus('error'));
  };

  const handleMarkComplete = async () => {
    try {
      await writes.current;
      const filled = worksheet.fields.filter((f) => {
        const v = values.get(f.id);
        return v !== undefined && v !== '' && !(Array.isArray(v) && v.length === 0);
      }).length;
      const pct = Math.round((filled / Math.max(worksheet.fields.length, 1)) * 100);
      const { markWorksheetComplete } = await import('@/lib/db');
      await markWorksheetComplete(worksheet.id, pct);
      setIsComplete(true);
    } catch {
      alert('خطا در ذخیره‌سازی. لطفاً دوباره امتحان کنید.');
    }
  };

  const handleClear = async () => {
    if (!confirm('آیا مطمئن هستید؟ تمام پاسخ‌های این برگه پاک خواهد شد.')) return;
    clearingRef.current = true;
    setIsClearing(true);
    setClearStatus('clearing');
    try {
      await writes.current.catch(() => {});
      const { clearWorksheetAnswers } = await import('@/lib/db');
      await clearWorksheetAnswers(worksheet.id);
      setValues(new Map());
      setIsComplete(false);
      setSaveStatus('idle');
      setClearStatus('cleared');
    } catch {
      setClearStatus('idle');
      alert('خطا در پاک کردن داده‌ها.');
    } finally {
      clearingRef.current = false;
      setIsClearing(false);
    }
  };

  if (loading) return <p>در حال بارگذاری پاسخ‌ها...</p>;

  return (
    <div className="space-y-6">
      {/* Completion banner */}
      {isComplete && (
        <div className="rounded-xl border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-800 dark:border-green-800 dark:bg-green-950/30 dark:text-green-300">
          ✓ این برگه تکمیل‌شده علامت‌گذاری شده است.
        </div>
      )}

      {/* Save status */}
      {saveStatus !== 'idle' && (
        <p className="text-xs text-muted-foreground">
          {saveStatus === 'error' ? 'ذخیره‌سازی انجام نشد؛ از پاسخ‌های خود نسخه پشتیبان بگیرید.' : saveStatus === 'saving' ? 'در حال ذخیره...' : 'ذخیره شد ✓'}
        </p>
      )}

      {clearStatus !== 'idle' && (
        <p role="status" className="text-xs text-muted-foreground">
          {clearStatus === 'clearing' ? 'در حال پاک کردن پاسخ‌ها...' : 'پاسخ‌ها پاک شد ✓'}
        </p>
      )}

      {/* Fields */}
      {worksheet.fields.map((field) => (
        <div key={field.id} className="space-y-2">
          <label htmlFor={field.id} className="block text-sm font-medium text-foreground">
            {field.label}
            {field.required && <span className="ms-1 text-red-500">*</span>}
          </label>
          {field.hint && (
            <p className="text-xs leading-5 text-muted-foreground">{field.hint}</p>
          )}
          <FieldRenderer
            field={field}
            value={values.get(field.id)}
            onChange={(v) => handleChange(field.id, v)}
            disabled={isClearing}
          />
        </div>
      ))}

      {/* Repeatable groups */}
      {worksheet.repeatableGroups?.map((group) => {
        const groupValues = (values.get(group.id) as Record<string, string | number>[] | undefined) ?? [{}];
        return (
          <div key={group.id} className="space-y-3 rounded-xl border border-border p-4">
            <div className="flex items-center justify-between">
              <p className="text-sm font-medium text-foreground">{group.label}</p>
              <button
                type="button"
                onClick={() => handleChange(group.id, [...groupValues, {}] as FieldValue)}
                disabled={isClearing}
                className="rounded-lg border border-dashed border-border px-3 py-1.5 text-xs text-muted-foreground hover:bg-secondary/40"
              >
                + {group.addLabel}
              </button>
            </div>
            {groupValues.map((rowValues, rowIdx) => (
              <div key={rowIdx} className="rounded-lg border border-border/60 p-3">
                <div className="mb-2 flex justify-end">
                  {rowIdx > 0 && (
                    <button
                      type="button"
                      onClick={() => handleChange(group.id, groupValues.filter((_, i) => i !== rowIdx) as FieldValue)}
                      disabled={isClearing}
                      className="text-xs text-muted-foreground hover:text-red-500"
                    >
                      حذف
                    </button>
                  )}
                </div>
                {group.fields.map((field) => (
                  <div key={field.id} className="mb-3 space-y-1.5">
                    <label className="block text-xs font-medium text-foreground">{field.label}</label>
                    <FieldRenderer
                      field={field}
                      value={rowValues[field.id] as FieldValue}
                      onChange={(v) => {
                        const updated = groupValues.map((r, i) =>
                          i === rowIdx ? { ...r, [field.id]: v } : r
                        );
                        handleChange(group.id, updated as FieldValue);
                      }}
                      disabled={isClearing}
                    />
                  </div>
                ))}
              </div>
            ))}
          </div>
        );
      })}

      {/* Actions */}
      <div className="flex flex-wrap items-center gap-3 border-t border-border pt-6">
        {!isComplete && (
          <button
            type="button"
            onClick={handleMarkComplete}
            disabled={isClearing}
            className="rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-opacity hover:opacity-90"
          >
            علامت‌گذاری به عنوان تکمیل‌شده
          </button>
        )}
        <button
          type="button"
          onClick={handleClear}
          disabled={isClearing}
          className="rounded-lg border border-border px-4 py-2 text-sm text-muted-foreground transition-colors hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/30"
        >
          پاک کردن پاسخ‌ها
        </button>
      </div>
    </div>
  );
}
