import type { Section } from '@/lib/types';
import { plainText } from '@/lib/content-presentation';
import { ContentRenderer } from './content-renderer';
import { ReferenceText } from './reference-text';

// Print identifiers remain in the data; an already descriptive heading does not need its code.
function guideTitle(title: string) {
  return plainText(title.replace(/^(?:P\d{2}|D\d{2}|I-\d{2})\s*(?:[—–]\s*)?/, ''));
}

export function SourceGuide({ sections }: { sections: Section[] }) {
  return <div className="source-guide">{sections.map(section => <details key={section.id} id={`guide-${section.id}`} className="guide-section">
    <summary>{guideTitle(section.title)}</summary>
    <div className="guide-section-content">
      <ContentRenderer blocks={section.content} />
      {section.subsections.map(sub => section.subsections.length > 8 ?
        <details key={sub.id} className="guide-subsection"><summary>{guideTitle(sub.title)}</summary><ContentRenderer blocks={sub.content} /></details> :
        <div key={sub.id}><h3 className="mt-5 mb-3 font-semibold"><ReferenceText text={sub.title} /></h3><ContentRenderer blocks={sub.content} /></div>
      )}
    </div>
  </details>)}</div>;
}
