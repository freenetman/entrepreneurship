'use client';

import { useEffect, useLayoutEffect, useRef, type TextareaHTMLAttributes } from 'react';
import type { WorksheetField } from '@/lib/types';
import './worksheet-fields.css';

export type FieldValue = string | string[] | number | Record<string, string | number>[];

interface FieldProps {
  field: WorksheetField;
  value: FieldValue | undefined;
  onChange: (v: FieldValue) => void;
  disabled?: boolean;
  controlId?: string;
  labelledBy?: string;
  describedBy?: string;
}

const fa = (value: number) => value.toLocaleString('fa-IR');
const inputClass = 'worksheet-input';

/** Keep long questions and answers visible, including after a viewport change. */
function GrowingTextarea(props: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  const element = useRef<HTMLTextAreaElement>(null);
  const resize = () => {
    const textarea = element.current;
    if (!textarea) return;
    textarea.style.height = 'auto';
    textarea.style.height = `${Math.max(88, textarea.scrollHeight)}px`;
  };

  useLayoutEffect(resize, [props.value]);
  useEffect(() => {
    const textarea = element.current;
    if (!textarea || typeof ResizeObserver === 'undefined') return;
    let previousWidth = textarea.getBoundingClientRect().width;
    const observer = new ResizeObserver(() => {
      const width = textarea.getBoundingClientRect().width;
      if (width !== previousWidth) {
        previousWidth = width;
        resize();
      }
    });
    observer.observe(textarea);
    return () => observer.disconnect();
  }, []);

  return <textarea {...props} ref={element} />;
}

export function TextField({ field, value, onChange, disabled, controlId, describedBy }: FieldProps) {
  return (
    <input
      type="text"
      id={controlId ?? field.id}
      value={(value as string) ?? ''}
      onChange={(event) => onChange(event.target.value)}
      placeholder={field.placeholder}
      maxLength={field.maxLength}
      aria-describedby={describedBy}
      aria-required={field.required || undefined}
      disabled={disabled}
      className={inputClass}
    />
  );
}

export function TextareaField({ field, value, onChange, disabled, controlId, describedBy }: FieldProps) {
  return (
    <GrowingTextarea
      id={controlId ?? field.id}
      rows={field.rows ?? 4}
      value={(value as string) ?? ''}
      onChange={(event) => onChange(event.target.value)}
      placeholder={field.placeholder}
      maxLength={field.maxLength}
      aria-describedby={describedBy}
      aria-required={field.required || undefined}
      disabled={disabled}
      className={inputClass}
    />
  );
}

export function CheckboxGroupField({ field, value, onChange, disabled, controlId, labelledBy, describedBy }: FieldProps) {
  const selected = (value as string[]) ?? [];
  const toggle = (option: string) => onChange(selected.includes(option) ? selected.filter((item) => item !== option) : [...selected, option]);

  return (
    <fieldset aria-labelledby={labelledBy} aria-describedby={describedBy} className="min-w-0">
      <legend className="sr-only">{field.label}</legend>
      <div className="grid gap-2 sm:grid-cols-2">
        {field.options?.map((option, index) => (
          <label key={option.value} className="worksheet-choice">
            <input
              type="checkbox"
              id={`${controlId ?? field.id}-${index}`}
              value={option.value}
              checked={selected.includes(option.value)}
              onChange={() => toggle(option.value)}
              disabled={disabled}
              className="h-5 w-5 shrink-0 rounded accent-primary"
            />
            <span>{option.label}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}

export function RadioGroupField({ field, value, onChange, disabled, controlId, labelledBy, describedBy }: FieldProps) {
  return (
    <fieldset aria-labelledby={labelledBy} aria-describedby={describedBy} className="min-w-0">
      <legend className="sr-only">{field.label}</legend>
      <div className="grid gap-2 sm:grid-cols-2">
        {field.options?.map((option, index) => (
          <label key={option.value} className="worksheet-choice">
            <input
              type="radio"
              id={`${controlId ?? field.id}-${index}`}
              name={controlId ?? field.id}
              value={option.value}
              checked={value === option.value}
              onChange={() => onChange(option.value)}
              disabled={disabled}
              className="h-5 w-5 shrink-0 accent-primary"
            />
            <span>{option.label}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}

export function NumberField({ field, value, onChange, disabled, controlId, describedBy }: FieldProps) {
  return (
    <input
      type="number"
      inputMode="decimal"
      id={controlId ?? field.id}
      value={(value as number) ?? ''}
      onChange={(event) => onChange(Number.isFinite(event.target.valueAsNumber) ? event.target.valueAsNumber : '')}
      min={field.min}
      max={field.max}
      aria-describedby={describedBy}
      aria-required={field.required || undefined}
      disabled={disabled}
      className={inputClass}
    />
  );
}

export function DateField({ field, value, onChange, disabled, controlId, describedBy }: FieldProps) {
  return (
    <input
      type="date"
      id={controlId ?? field.id}
      value={(value as string) ?? ''}
      onChange={(event) => onChange(event.target.value)}
      aria-describedby={describedBy}
      aria-required={field.required || undefined}
      disabled={disabled}
      className={inputClass}
      dir="ltr"
    />
  );
}

export function RatingField({ field, value, onChange, disabled, labelledBy, describedBy }: FieldProps) {
  const max = field.max ?? 5;
  const current = (value as number) ?? 0;
  return (
    <div className="flex flex-wrap gap-2" role="group" aria-label={labelledBy ? undefined : field.label} aria-labelledby={labelledBy} aria-describedby={describedBy}>
      {Array.from({ length: max }, (_, index) => index + 1).map((rating) => (
        <button
          key={rating}
          type="button"
          onClick={() => onChange(rating)}
          disabled={disabled}
          aria-label={`${fa(rating)} از ${fa(max)}`}
          aria-pressed={rating === current}
          className={`min-h-11 min-w-11 rounded-lg border px-3 py-2 text-base transition-colors disabled:opacity-60 ${
            rating === current ? 'border-primary bg-primary text-primary-foreground' : 'border-border hover:bg-secondary'
          }`}
        >
          {max <= 5 ? <span aria-hidden="true" className={`text-xl ${rating <= current ? 'text-amber-500' : 'text-muted-foreground'}`}>★</span> : fa(rating)}
        </button>
      ))}
    </div>
  );
}

/** Source-provided prompts are not learner answers, even after rows are removed. */
export function isSourceCell(field: WorksheetField, key: string, value: string | number): boolean {
  return String(value).trim() !== '' && (field.initialRows ?? []).some((row) => row[key] === value);
}

export function TableRowsField({ field, value, onChange, disabled, controlId, labelledBy, describedBy }: FieldProps) {
  const columns = field.columns ?? [];
  const rows = (value as Record<string, string | number>[]) ?? field.initialRows ?? [];
  const id = controlId ?? field.id;
  const container = useRef<HTMLDivElement>(null);
  const addButton = useRef<HTMLButtonElement>(null);
  const pendingFocus = useRef<number | null>(null);

  useEffect(() => {
    if (pendingFocus.current === null) return;
    const row = container.current?.querySelector(`[data-row-index="${pendingFocus.current}"]`);
    const input = row?.querySelector<HTMLInputElement | HTMLTextAreaElement>('input, textarea');
    (input ?? addButton.current)?.focus();
    pendingFocus.current = null;
  }, [rows.length]);

  const addRow = () => {
    pendingFocus.current = rows.length;
    onChange([...rows, Object.fromEntries(columns.map((column) => [column.key, '']))]);
  };

  const removeRow = (index: number) => {
    const hasAnswer = columns.some((column) => {
      const cell = rows[index][column.key] ?? '';
      return String(cell).trim() !== '' && !isSourceCell(field, column.key, cell);
    });
    if (hasAnswer && !confirm(`ردیف ${fa(index + 1)} و پاسخ‌های آن حذف شود؟`)) return;
    pendingFocus.current = Math.min(index, rows.length - 2);
    onChange(rows.filter((_, rowIndex) => rowIndex !== index));
  };

  const updateCell = (rowIndex: number, key: string, cell: string | number) => {
    onChange(rows.map((row, index) => index === rowIndex ? { ...row, [key]: cell } : row));
  };

  return (
    <div ref={container} className="worksheet-table-field min-w-0 space-y-3">
      <div className="worksheet-table-wrap">
        <table className="worksheet-table" role="table" aria-labelledby={labelledBy} aria-describedby={describedBy}>
          {!labelledBy && <caption className="sr-only">{field.label}</caption>}
          <thead role="rowgroup">
            <tr role="row">
              {columns.map((column) => <th key={column.key} scope="col" role="columnheader">{column.label}</th>)}
              <th scope="col" role="columnheader" className="worksheet-actions-heading">ردیف</th>
            </tr>
          </thead>
          <tbody role="rowgroup">
            {rows.length === 0 && (
              <tr role="row">
                <td role="cell" colSpan={columns.length + 1} className="worksheet-empty-row">
                  برای شروع، یک ردیف اضافه کنید.
                </td>
              </tr>
            )}
            {rows.map((row, rowIndex) => (
              <tr key={rowIndex} role="row" data-row-index={rowIndex}>
                {columns.map((column) => {
                  const cellId = `${id}-row-${rowIndex}-${column.key}`;
                  const label = `${column.label}، ردیف ${fa(rowIndex + 1)}`;
                  const cell = row[column.key] ?? '';
                  return (
                    <td key={column.key} role="cell">
                      <label htmlFor={cellId} className="worksheet-cell-label">{column.label}</label>
                      {column.inputType === 'number' || column.inputType === 'rating' ? (
                        <input
                          type="number"
                          inputMode="decimal"
                          id={cellId}
                          aria-label={label}
                          value={cell}
                          onChange={(event) => updateCell(rowIndex, column.key, Number.isFinite(event.target.valueAsNumber) ? event.target.valueAsNumber : '')}
                          disabled={disabled}
                          className={inputClass}
                        />
                      ) : column.inputType === 'date' ? (
                        <input
                          type="date"
                          id={cellId}
                          aria-label={label}
                          value={String(cell)}
                          onChange={(event) => updateCell(rowIndex, column.key, event.target.value)}
                          disabled={disabled}
                          className={inputClass}
                          dir="ltr"
                        />
                      ) : (
                        <GrowingTextarea
                          rows={2}
                          id={cellId}
                          aria-label={label}
                          value={String(cell)}
                          onChange={(event) => updateCell(rowIndex, column.key, event.target.value)}
                          disabled={disabled}
                          className={`${inputClass}${isSourceCell(field, column.key, cell) ? ' worksheet-source-cell' : ''}`}
                        />
                      )}
                    </td>
                  );
                })}
                <td role="cell" className="worksheet-row-actions">
                  <div>
                    <span className="worksheet-row-number">ردیف {fa(rowIndex + 1)}</span>
                    <button
                      type="button"
                      onClick={() => removeRow(rowIndex)}
                      aria-label={`حذف ردیف ${fa(rowIndex + 1)} از ${field.label}`}
                      disabled={disabled}
                      className="worksheet-remove-row"
                    >
                      حذف ردیف
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <button ref={addButton} type="button" onClick={addRow} disabled={disabled} className="worksheet-add-row">
        <span aria-hidden="true">+</span> افزودن ردیف
      </button>
    </div>
  );
}

export function FieldRenderer(props: FieldProps) {
  switch (props.field.type) {
    case 'textarea':
    case 'derived':
    case 'evidence':
    case 'decision-record': return <TextareaField {...props} />;
    case 'checkbox': return <CheckboxGroupField {...props} />;
    case 'radio': return <RadioGroupField {...props} />;
    case 'number': return <NumberField {...props} />;
    case 'date': return <DateField {...props} />;
    case 'rating': return <RatingField {...props} />;
    case 'table-rows': return <TableRowsField {...props} />;
    default: return <TextField {...props} />;
  }
}
