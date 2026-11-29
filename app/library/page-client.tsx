'use client';

import dynamic from 'next/dynamic';
import type { GlossaryTerm } from '@/lib/types';

const GlossarySection = dynamic(
  () => import('@/components/library/glossary-section').then((m) => m.GlossarySection),
  { ssr: false }
);

export function LibraryPageClient({ terms }: { terms: GlossaryTerm[] }) {
  return <GlossarySection terms={terms} />;
}
