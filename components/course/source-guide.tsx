import type { Section } from '@/lib/types';
import { prepareSourceGuide } from '@/lib/source-guide-presentation';
import { ContentRenderer } from './content-renderer';

export function SourceGuide({ sections, headingLevel = 2 }: { sections: Section[]; headingLevel?: 2 | 3 }) {
  const Heading = headingLevel === 2 ? 'h2' : 'h3';
  const Subheading = headingLevel === 2 ? 'h3' : 'h4';
  return <div className="source-guide">{prepareSourceGuide(sections).map(section => section.content.length || section.subsections.length ?
    <details key={section.id} id={`guide-${section.id}`} className="guide-section">
      <summary><Heading className="inline">{section.title}</Heading></summary>
      <div className="guide-section-content">
        <ContentRenderer blocks={section.content} />
        {section.subsections.map(sub => section.subsections.length > 8 ?
          <details key={sub.id} id={`guide-${sub.id}`} className="guide-subsection"><summary><Subheading className="inline">{sub.title}</Subheading></summary><ContentRenderer blocks={sub.content} /></details> :
          <div key={sub.id} id={`guide-${sub.id}`}><Subheading className="mt-5 mb-3 font-semibold">{sub.title}</Subheading><ContentRenderer blocks={sub.content} /></div>
        )}
      </div>
    </details> : <Heading key={section.id} id={`guide-${section.id}`} className="mt-6 mb-3 font-semibold">{section.title}</Heading>
  )}</div>;
}
