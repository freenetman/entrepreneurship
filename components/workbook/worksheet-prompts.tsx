import type { Worksheet, WorksheetField } from '@/lib/types';

const displayLabel = (text: string) => text.replace(/[0-9]/g, (digit) => '۰۱۲۳۴۵۶۷۸۹'[Number(digit)]);

/** Public source prompts only: saved answers are loaded separately in the browser. */
function FieldPrompts({ field, id, nested = false }: { field: WorksheetField; id: string; nested?: boolean }) {
  const Heading = nested ? 'h4' : 'h3';
  return (
    <section id={`answer-${id}`} aria-labelledby={`${id}-label`} className="min-w-0 space-y-3">
      <Heading id={`${id}-label`} className="text-base font-semibold leading-8 text-foreground">{displayLabel(field.label)}</Heading>
      {field.hint && <p className="text-sm leading-7 text-muted-foreground">{field.hint}</p>}
      {field.placeholder && <p className="text-sm leading-7 text-muted-foreground">{field.placeholder}</p>}
      {field.type === 'table-rows' && !!field.columns?.length && (
        <div className="worksheet-table-wrap">
          <table className="worksheet-table" aria-labelledby={`${id}-label`}>
            <thead><tr>{field.columns.map((column) => <th key={column.key} scope="col">{column.label}</th>)}</tr></thead>
            <tbody>
              {(field.initialRows?.length ? field.initialRows : [{}]).map((row, rowIndex) => (
                <tr key={rowIndex}>
                  {field.columns!.map((column) => (
                    <td key={column.key}>
                      <span className="worksheet-cell-label" aria-hidden="true">{column.label}</span>
                      <span className="block min-h-8 whitespace-pre-wrap break-words leading-8">{row[column.key] ?? ''}</span>
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {!!field.options?.length && <ul className="list-inside list-disc space-y-2 leading-8">{field.options.map((option) => <li key={option.value}>{option.label}</li>)}</ul>}
    </section>
  );
}

export function WorksheetPrompts({ worksheet }: { worksheet: Worksheet }) {
  return (
    <div className="min-w-0 space-y-8" data-worksheet-prompts>
      {worksheet.fields.map((field) => <FieldPrompts key={field.id} field={field} id={`${worksheet.id}-${field.id}`} />)}
      {worksheet.repeatableGroups?.map((group) => (
        <section key={group.id} aria-labelledby={`${worksheet.id}-${group.id}-label`} className="min-w-0 space-y-4 border-t border-border pt-6">
          <h3 id={`${worksheet.id}-${group.id}-label`} className="text-base font-semibold leading-8 text-foreground">{group.label}</h3>
          {group.fields.map((field) => <FieldPrompts key={field.id} field={field} id={`${worksheet.id}-${group.id}-0-${field.id}`} nested />)}
        </section>
      ))}
    </div>
  );
}
