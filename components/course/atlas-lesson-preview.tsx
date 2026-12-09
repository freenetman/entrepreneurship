import Link from 'next/link';
import { getChapter } from '@/lib/content';
import { readableTitle } from '@/lib/reading-units';
import './atlas-lesson-preview.css';

const previewSectionIds = ['ch01-s6', 'ch01-s12', 'ch01-s14', 'ch01-s15'] as const;

/** A short excerpt of the published lesson, with links to its existing sections. */
export function AtlasLessonPreview() {
  const chapter = getChapter('chapter-01');
  if (!chapter) return null;

  const definitionSection = chapter.sections.find(section => section.id === previewSectionIds[0]);
  const definition = definitionSection?.content.find(block =>
    block.type === 'paragraph' && block.text?.startsWith('تعریف کاری فصل '),
  )?.text;
  if (!definition || !definitionSection) return null;

  const outline = previewSectionIds.flatMap(id => {
    const section = chapter.sections.find(item => item.id === id);
    return section ? [section] : [];
  });
  const chapterUrl = `/course/${chapter.slug}`;

  return (
    <section className="atlas-lesson-preview" aria-labelledby="atlas-lesson-title">
      <div className="atlas-lesson-reading">
        <header className="atlas-lesson-header">
          <p>برشی از فصل اول</p>
          <h2 id="atlas-lesson-title">{readableTitle(chapter.title)}</h2>
        </header>
        <blockquote className="atlas-lesson-excerpt" cite={`${chapterUrl}#${definitionSection.id}`}>
          <span className="atlas-lesson-excerpt-label">تعریف کاری فصل</span>
          <p>{definition.replace(/^تعریف کاری فصل\s+/, '')}</p>
        </blockquote>
        <div className="atlas-lesson-actions">
          <Link className="atlas-lesson-continue" href={`${chapterUrl}#${definitionSection.id}`} prefetch={false}>ادامه‌ی فصل اول</Link>
          <Link className="atlas-lesson-mobile-outline" href={chapterUrl} prefetch={false}>دیدن بخش‌های فصل</Link>
        </div>
      </div>

      <nav className="atlas-lesson-outline" aria-label="چند بخش از فصل اول">
        <h3>در این فصل می‌خوانید</h3>
        <ol>
          {outline.map((section, index) => (
            <li key={section.id}>
              <Link href={`${chapterUrl}#${section.id}`} prefetch={false} className={index === 0 ? 'atlas-lesson-outline-excerpt' : undefined}>
                <span className="atlas-lesson-outline-dot" aria-hidden="true" />
                <span>{readableTitle(section.title)}</span>
              </Link>
            </li>
          ))}
        </ol>
      </nav>
    </section>
  );
}
