'use client';

import { useState } from 'react';
import type { WorksheetField } from '@/lib/types';

type FieldValue = string | string[] | number | Record<string, string | number>[];

interface FieldProps {
  field: WorksheetField;
  value: FieldValue | undefined;
  onChange: (v: FieldValue) => void;
  disabled?: boolean;
}

const inputClass =
  'w-full rounded-lg border border-border bg-card px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-ring disabled:opacity-60';
const textareaClass =
  'w-full rounded-lg border border-border bg-card px-3 py-2 text-sm leading-7 focus:outline-none focus:ring-2 focus:ring-ring resize-y disabled:opacity-60';

export function TextField({ field, value, onChange, disabled }: FieldProps) {
  return (
    <input
      type="text"
      id={field.id}
      value={(value as string) ?? ''}
      onChange={(e) => onChange(e.target.value)}
      placeholder={field.placeholder}
      maxLength={field.maxLength}
      disabled={disabled}
      className={inputClass}
    />
  );
}

export function TextareaField({ field, value, onChange, disabled }: FieldProps) {
  return (
    <textarea
      id={field.id}
      rows={field.rows ?? 4}
      value={(value as string) ?? ''}
      onChange={(e) => onChange(e.target.value)}
      placeholder={field.placeholder}
      maxLength={field.maxLength}
      disabled={disabled}
      className={textareaClass}
    />
  );
}

export function CheckboxGroupField({ field, value, onChange, disabled }: FieldProps) {
  const selected = (value as string[]) ?? [];
  const toggle = (v: string) => {
    const next = selected.includes(v) ? selected.filter((s) => s !== v) : [...selected, v];
    onChange(next);
  };
  return (
    <fieldset>
      <legend className="sr-only">{field.label}</legend>
      <div className="grid gap-2 sm:grid-cols-2">
        {field.options?.map((opt) => (
          <label key={opt.value} className="flex cursor-pointer items-center gap-2.5 rounded-lg border border-border p-2.5 text-sm transition-colors hover:bg-secondary/40">
            <input
              type="checkbox"
              value={opt.value}
              checked={selected.includes(opt.value)}
              onChange={() => toggle(opt.value)}
              disabled={disabled}
              className="h-4 w-4 rounded accent-primary"
            />
            {opt.label}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

export function RadioGroupField({ field, value, onChange, disabled }: FieldProps) {
  return (
    <fieldset>
      <legend className="sr-only">{field.label}</legend>
      <div className="grid gap-2 sm:grid-cols-2">
        {field.options?.map((opt) => (
          <label key={opt.value} className="flex cursor-pointer items-center gap-2.5 rounded-lg border border-border p-2.5 text-sm transition-colors hover:bg-secondary/40">
            <input
              type="radio"
              name={field.id}
              value={opt.value}
              checked={value === opt.value}
              onChange={() => onChange(opt.value)}
              disabled={disabled}
              className="h-4 w-4 accent-primary"
            />
            {opt.label}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

export function NumberField({ field, value, onChange, disabled }: FieldProps) {
  return (
    <input
      type="number"
      id={field.id}
      value={(value as number) ?? ''}
      onChange={(e) => onChange(e.target.value === '' ? '' : e.target.valueAsNumber)}
      min={field.min}
      max={field.max}
      disabled={disabled}
      className={inputClass}
    />
  );
}

export function DateField({ field, value, onChange, disabled }: FieldProps) {
  return (
    <input
      type="date"
      id={field.id}
      value={(value as string) ?? ''}
      onChange={(e) => onChange(e.target.value)}
      disabled={disabled}
      className={inputClass}
      dir="ltr"
    />
  );
}

export function RatingField({ field, value, onChange, disabled }: FieldProps) {
  const max = field.max ?? 5;
  const current = (value as number) ?? 0;
  if (max <= 5) {
    return (
      <div className="flex gap-1" role="group" aria-label={field.label}>
        {Array.from({ length: max }, (_, i) => i + 1).map((n) => (
          <button
            key={n}
            type="button"
            onClick={() => onChange(n)}
            disabled={disabled}
            aria-label={`${n} ستاره`}
            className={`text-2xl transition-colors ${n <= current ? 'text-amber-400' : 'text-muted-foreground/30'}`}
          >
            ★
          </button>
        ))}
      </div>
    );
  }
  return (
    <div className="flex flex-wrap gap-1.5" role="group" aria-label={field.label}>
      {Array.from({ length: max }, (_, i) => i + 1).map((n) => (
        <button
          key={n}
          type="button"
          onClick={() => onChange(n)}
          disabled={disabled}
          className={`min-w-8 rounded-lg border px-2 py-1 text-sm transition-colors ${
            n === current ? 'border-primary bg-primary text-primary-foreground' : 'border-border hover:bg-secondary'
          }`}
        >
          {n}
        </button>
      ))}
    </div>
  );
}

export function TableRowsField({ field, value, onChange, disabled }: FieldProps) {
  const columns = field.columns ?? [];
  const rows = (value as Record<string, string | number>[]) ?? field.initialRows ?? [];

  const addRow = () => {
    const newRow: Record<string, string | number> = {};
    columns.forEach((col) => (newRow[col.key] = ''));
    onChange([...rows, newRow]);
  };

  const removeRow = (idx: number) => {
    onChange(rows.filter((_, i) => i !== idx));
  };

  const updateCell = (rowIdx: number, colKey: string, cellValue: string | number) => {
    const updated = rows.map((row, i) => (i === rowIdx ? { ...row, [colKey]: cellValue } : row));
    onChange(updated);
  };

  return (
    <div className="space-y-3">
      <div className="overflow-x-auto rounded-xl border border-border">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-border bg-secondary/50">
              {columns.map((col) => (
                <th key={col.key} scope="col" className="px-3 py-2.5 text-start font-medium text-foreground" style={col.width ? { width: col.width } : {}}>
                  {col.label}
                </th>
              ))}
              {!disabled && <th scope="col" className="w-10 px-2 py-2.5" />}
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 && (
              <tr>
                <td colSpan={columns.length + 1} className="py-4 text-center text-xs text-muted-foreground">
                  هنوز ردیفی اضافه نشده
                </td>
              </tr>
            )}
            {rows.map((row, ri) => (
              <tr key={ri} className="border-b border-border/50 last:border-0">
                {columns.map((col) => (
                  <td key={col.key} className="px-2 py-1.5">
                    {col.inputType === 'textarea' ? (
                      <textarea
                        rows={2}
                        aria-label={`${col.label}، ردیف ${ri + 1}`}
                        value={String(row[col.key] ?? '')}
                        onChange={(e) => updateCell(ri, col.key, e.target.value)}
                        disabled={disabled}
                        className="w-full rounded border border-border bg-card px-2 py-1 text-xs focus:outline-none focus:ring-1 focus:ring-ring resize-none"
                      />
                    ) : col.inputType === 'number' ? (
                      <input
                        type="number"
                        aria-label={`${col.label}، ردیف ${ri + 1}`}
                        value={row[col.key] ?? ''}
                        onChange={(e) => updateCell(ri, col.key, e.target.value === '' ? '' : e.target.valueAsNumber)}
                        disabled={disabled}
                        className="w-full rounded border border-border bg-card px-2 py-1 text-xs focus:outline-none focus:ring-1 focus:ring-ring"
                      />
                    ) : (
                      <input
                        type="text"
                        aria-label={`${col.label}، ردیف ${ri + 1}`}
                        value={String(row[col.key] ?? '')}
                        onChange={(e) => updateCell(ri, col.key, e.target.value)}
                        disabled={disabled}
                        className="w-full rounded border border-border bg-card px-2 py-1 text-xs focus:outline-none focus:ring-1 focus:ring-ring"
                      />
                    )}
                  </td>
                ))}
                {!disabled && (
                  <td className="px-2 py-1.5">
                    <button
                      type="button"
                      onClick={() => removeRow(ri)}
                      aria-label="حذف ردیف"
                      className="rounded p-1 text-muted-foreground hover:bg-red-100 hover:text-red-600 dark:hover:bg-red-900/40"
                    >
                      ✕
                    </button>
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {!disabled && (
        <button
          type="button"
          onClick={addRow}
          className="rounded-lg border border-dashed border-border px-4 py-2 text-sm text-muted-foreground transition-colors hover:bg-secondary/40 hover:text-foreground"
        >
          + افزودن ردیف
        </button>
      )}
    </div>
  );
}

export function FieldRenderer({ field, value, onChange, disabled }: FieldProps) {
  switch (field.type) {
    case 'text': return <TextField field={field} value={value} onChange={onChange} disabled={disabled} />;
    case 'textarea': return <TextareaField field={field} value={value} onChange={onChange} disabled={disabled} />;
    case 'checkbox': return <CheckboxGroupField field={field} value={value} onChange={onChange} disabled={disabled} />;
    case 'radio': return <RadioGroupField field={field} value={value} onChange={onChange} disabled={disabled} />;
    case 'number': return <NumberField field={field} value={value} onChange={onChange} disabled={disabled} />;
    case 'date': return <DateField field={field} value={value} onChange={onChange} disabled={disabled} />;
    case 'rating': return <RatingField field={field} value={value} onChange={onChange} disabled={disabled} />;
    case 'table-rows': return <TableRowsField field={field} value={value} onChange={onChange} disabled={disabled} />;
    case 'derived': return <TextareaField field={field} value={value} onChange={onChange} disabled={disabled} />;
    case 'evidence': return <TextareaField field={field} value={value} onChange={onChange} disabled={disabled} />;
    case 'decision-record': return <TextareaField field={field} value={value} onChange={onChange} disabled={disabled} />;
    default: return <TextField field={field} value={value} onChange={onChange} disabled={disabled} />;
  }
}
