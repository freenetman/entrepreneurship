import Link from 'next/link';
import type { ContentBlock, Reference } from '@/lib/types';
import { prepareContentBlocks, splitCalloutText } from '@/lib/content-presentation';
import { ReferenceText } from './reference-text';
import { ENTREPRENEURSHIP_DIAGRAM, FigureZoom, LearningDiagram } from './learning-diagram';
import '@/app/content.css';

interface RendererProps { blocks: ContentBlock[]; references?: Reference[]; chapterId?: number }
interface BlockProps { block: ContentBlock; caption?: string; references?: Reference[]; chapterId?: number }

function CalloutIcon({ tone }: { tone: string }) {
  return <svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d={tone === 'reflection' ? 'M9 18h6m-6 3h6M8.5 14.5a6 6 0 1 1 7 0c-.8.6-1.2 1.1-1.2 2.5H9.7c0-1.4-.4-1.9-1.2-2.5Z' : tone === 'warning' ? 'm12 3 10 18H2L12 3Zm0 6v5m0 3h.01' : 'M12 6c-3-2-6-2-9-1v14c3-1 6-1 9 1 3-2 6-2 9-1V5c-3-1-6-1-9 1Zm0 0v14'} stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" /></svg>;
}

function Block({ block, caption, references, chapterId }: BlockProps) {
  const text = (value?: string) => <ReferenceText text={value ?? ''} references={references} chapterId={chapterId} />;
  switch (block.type) {
    case 'image': {
      if (!block.src) return null;
      if (block.src === ENTREPRENEURSHIP_DIAGRAM) return <LearningDiagram caption={caption} />;
      const alt = caption ?? (block.alt === 'نمودار آموزشی منبع' ? 'نمودار آموزشی' : block.alt ?? 'نمودار آموزشی');
      return <figure className="content-figure"><img src={block.src} alt={alt} loading="lazy" /><figcaption>{caption && <span>{text(caption)}</span>}<FigureZoom src={block.src} alt={alt} /></figcaption></figure>;
    }
    case 'paragraph': {
      if (block.text?.trim() === 'بازگشت به فهرست') return <Link className="content-back-link" href="/#learning-path">فهرست فصل‌های دوره</Link>;
      const callout = splitCalloutText(block.text ?? '');
      if (callout) return <aside className={`learning-callout callout-${callout.tone}`}><p className="callout-label"><CalloutIcon tone={callout.tone} />{callout.label}</p><p>{text(callout.text)}</p></aside>;
      return <p>{text(block.text)}</p>;
    }
    case 'heading':
      if (block.level === 3) return <h3>{text(block.text)}</h3>;
      if (block.level === 4) return <h4>{text(block.text)}</h4>;
      return <h2>{text(block.text)}</h2>;
    case 'unordered-list':
      return <ul className="content-list">{block.items?.map((item, index) => <li key={index}>{text(item)}</li>)}</ul>;
    case 'ordered-list':
      return <ol className="content-list content-list-ordered">{block.items?.map((item, index) => <li key={index}>{text(item)}</li>)}</ol>;
    case 'blockquote':
      return <blockquote>{text(block.text)}</blockquote>;
    case 'callout': {
      const tone = block.variant === 'info' ? 'definition' : block.variant ?? 'definition';
      return <aside className={`learning-callout callout-${tone}`}>
        {block.label && <p className="callout-label"><CalloutIcon tone={tone} />{text(block.label)}</p>}
        {block.content && <ContentRenderer blocks={block.content} references={references} chapterId={chapterId} />}
        {!block.content && block.text && <p>{text(block.text)}</p>}
      </aside>;
    }
    case 'table': {
      const headers = block.headers ?? [];
      // The final printed response area has an existing, persistent web worksheet.
      // Keep every prompt here and route answers to that worksheet instead of dots.
      if (chapterId === 16 && headers[0] === 'مهم‌ترین فرض باز' && /^\.{5,}$/.test(headers[1] ?? '')
        && (block.rows ?? []).every(row => row.length === 2 && /^\.{5,}$/.test(row[1]))) {
        return <aside className="learning-callout callout-reflection">
          <p className="callout-label">تصمیم ۹۰روزه‌ی شما</p>
          <ul className="content-list">{[headers[0], ...(block.rows ?? []).map(row => row[0])].map(prompt => <li key={prompt}>{text(prompt)}</li>)}</ul>
          <p><Link className="learning-inline-link" href="/workbook/W-16-21">ثبت پاسخ در تمرین «تصمیم ۹۰روزه بعد از دوره»</Link></p>
        </aside>;
      }
      const labelled = headers.length > 0 && (block.rows ?? []).every((row) => row.length === headers.length);
      return <div className={`content-table-wrap ${labelled ? 'has-column-labels' : ''}`} tabIndex={0} role="region" aria-label="جدول آموزشی">
        <table className="content-table">
          {headers.length > 0 && <thead><tr>{headers.map((header, index) => <th key={index} scope="col">{text(header)}</th>)}</tr></thead>}
          <tbody>{block.rows?.map((row, rowIndex) => <tr key={rowIndex}>{row.map((cell, cellIndex) => <td key={cellIndex}>{labelled && <span className="table-cell-label" aria-hidden="true">{text(headers[cellIndex])}</span>}<span className="table-cell-value">{text(cell)}</span></td>)}</tr>)}</tbody>
        </table>
      </div>;
    }
    case 'exercise-inline':
      return <aside className="learning-callout callout-reflection">{block.label && <p className="callout-label"><CalloutIcon tone="reflection" />{text(block.label)}</p>}{block.text && <p>{text(block.text)}</p>}{block.content && <ContentRenderer blocks={block.content} references={references} chapterId={chapterId} />}</aside>;
    default:
      return null;
  }
}

export function ContentRenderer({ blocks, references, chapterId }: RendererProps) {
  return <div className="prose-farsi">{prepareContentBlocks(blocks).map(({ block, caption }, index) => <Block key={index} block={block} caption={caption} references={references} chapterId={chapterId} />)}</div>;
}
