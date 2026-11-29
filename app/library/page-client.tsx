'use client';

import dynamic from 'next/dynamic';
import { Suspense } from 'react';
import type { GlossaryTerm } from '@/lib/types';

const GlossarySection = dynamic(
  () => import('@/components/library/glossary-section').then((m) => m.GlossarySection),
  { ssr: false }
);

export function LibraryPageClient({ terms }: { terms: GlossaryTerm[] }) {
  return <Suspense fallback={<p className="text-sm text-muted-foreground">در حال بارگذاری واژه‌نامه…</p>}><GlossarySection terms={terms} /></Suspense>;
}
