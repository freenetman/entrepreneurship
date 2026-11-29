'use client';

import { useEffect } from 'react';

interface Props {
  chapterId: number;
  sectionIds: string[];
}

export function ReadingTracker({ chapterId, sectionIds }: Props) {
  useEffect(() => {
    if (sectionIds.length === 0) return;

    const updateProgress = async (sectionId: string) => {
      try {
        const { updateReadingProgress } = await import('@/lib/db');
        await updateReadingProgress(chapterId, sectionId, sectionIds.length);
      } catch {
        // IndexedDB may not be available (private browsing, etc.)
      }
    };

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            updateProgress(entry.target.id);
          }
        });
      },
      { rootMargin: '0px 0px -40% 0px', threshold: 0.1 }
    );

    sectionIds.forEach((id) => {
      const el = document.getElementById(id);
      if (el) observer.observe(el);
    });

    return () => observer.disconnect();
  }, [chapterId, sectionIds]);

  return null;
}
