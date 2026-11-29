import type { Section } from '@/lib/types';
import { ContentRenderer } from './content-renderer';

export function SourceGuide({ sections }: { sections: Section[] }) {
  return <div className="space-y-3">{sections.map(section => <details key={section.id} className="rounded-xl border border-border p-4">
    <summary className="cursor-pointer font-semibold">{section.title}</summary>
    <ContentRenderer blocks={section.content} />
    {section.subsections.map(sub => <div key={sub.id}><h3 className="mt-5 font-semibold">{sub.title}</h3><ContentRenderer blocks={sub.content} /></div>)}
  </details>)}</div>;
}
