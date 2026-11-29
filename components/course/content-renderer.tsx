import type { ContentBlock } from '@/lib/types';

function CalloutIcon({ variant }: { variant: string }) {
  if (variant === 'warning') return <span aria-hidden>⚠️</span>;
  if (variant === 'example') return <span aria-hidden>📌</span>;
  if (variant === 'summary') return <span aria-hidden>📋</span>;
  if (variant === 'tip') return <span aria-hidden>💡</span>;
  return <span aria-hidden>ℹ️</span>;
}

function calloutBg(variant: string): string {
  switch (variant) {
    case 'warning': return 'border-amber-300 bg-amber-50 dark:border-amber-700 dark:bg-amber-950/30';
    case 'example': return 'border-blue-200 bg-blue-50 dark:border-blue-800 dark:bg-blue-950/30';
    case 'summary': return 'border-primary/30 bg-primary/5';
    case 'tip': return 'border-green-200 bg-green-50 dark:border-green-800 dark:bg-green-950/30';
    default: return 'border-border bg-secondary/40';
  }
}

function Block({ block }: { block: ContentBlock }) {
  switch (block.type) {
    case 'image':
      return <figure className="my-5"><img src={block.src} alt={block.alt ?? 'نمودار آموزشی'} className="mx-auto h-auto max-w-full rounded-lg" loading="lazy" /></figure>;
    case 'paragraph':
      return <p className="my-3 leading-8 text-foreground">{block.text}</p>;

    case 'heading':
      if (block.level === 3) return <h3 className="mt-6 mb-2 text-lg font-semibold text-foreground">{block.text}</h3>;
      if (block.level === 4) return <h4 className="mt-4 mb-2 font-medium text-foreground">{block.text}</h4>;
      return <h2 className="mt-8 mb-3 text-xl font-bold text-foreground">{block.text}</h2>;

    case 'unordered-list':
      return (
        <ul className="my-3 space-y-1 ps-6 list-disc marker:text-primary">
          {block.items?.map((item, i) => (
            <li key={i} className="leading-7">{item}</li>
          ))}
        </ul>
      );

    case 'ordered-list':
      return (
        <ol className="my-3 space-y-1 ps-6 list-decimal marker:text-primary">
          {block.items?.map((item, i) => (
            <li key={i} className="leading-7">{item}</li>
          ))}
        </ol>
      );

    case 'blockquote':
      return (
        <blockquote className="my-4 border-s-4 border-primary/40 ps-4 italic text-muted-foreground leading-7">
          {block.text}
        </blockquote>
      );

    case 'callout':
      return (
        <aside className={`my-5 rounded-xl border p-4 ${calloutBg(block.variant ?? 'info')}`}>
          {block.label && (
            <p className="mb-2 flex items-center gap-2 font-semibold text-foreground">
              <CalloutIcon variant={block.variant ?? 'info'} />
              {block.label}
            </p>
          )}
          {block.content?.map((inner, i) => <Block key={i} block={inner} />)}
          {!block.content && block.text && <p className="leading-7 text-foreground">{block.text}</p>}
        </aside>
      );

    case 'table':
      return (
        <div className="my-5 overflow-x-auto rounded-xl border border-border">
          <table className="w-full text-sm">
            {block.headers && block.headers.length > 0 && (
              <thead>
                <tr className="border-b border-border bg-secondary/50">
                  {block.headers.map((h, i) => (
                    <th key={i} scope="col" className="px-4 py-3 text-start font-semibold text-foreground">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
            )}
            <tbody>
              {block.rows?.map((row, ri) => (
                <tr key={ri} className="border-b border-border/50 last:border-0 hover:bg-secondary/20">
                  {row.map((cell, ci) => (
                    <td key={ci} className="px-4 py-3 leading-6 text-foreground/90">
                      {cell}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      );

    default:
      return null;
  }
}

export function ContentRenderer({ blocks }: { blocks: ContentBlock[] }) {
  return (
    <div className="prose-farsi">
      {blocks.map((block, i) => <Block key={i} block={block} />)}
    </div>
  );
}
