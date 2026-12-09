import type { GlossaryTerm } from '@/lib/types';
import { GlossarySection } from '@/components/library/glossary-section';

export function LibraryPageClient({ terms }: { terms: GlossaryTerm[] }) {
  return <GlossarySection terms={terms} />;
}
