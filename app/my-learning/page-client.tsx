'use client';

import dynamic from 'next/dynamic';
import type { LearningChapterMeta } from '@/lib/learning-summary';

const LearningDashboard = dynamic(
  () => import('@/components/my-learning/learning-dashboard').then((m) => m.LearningDashboard),
  { ssr: false, loading: () => <p className="py-8 text-sm text-muted-foreground">در حال بارگذاری...</p> }
);

export function MyLearningPageClient({ chapters }: { chapters: LearningChapterMeta[] }) {
  return <LearningDashboard chapters={chapters} />;
}
