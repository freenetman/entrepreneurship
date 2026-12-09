'use client';

import { useEffect } from 'react';
import { learningStations } from '@/lib/learning-route';

/** Preserve existing links to a station when its native disclosure is collapsed. */
export function LearningAtlasNavigation() {
  useEffect(() => {
    let frame = 0;
    function revealStation() {
      const station = learningStations.find(({ id }) => window.location.hash === `#${id}`);
      if (!station) return;
      const panel = document.getElementById(station.id);
      if (!(panel instanceof HTMLDetailsElement)) return;
      panel.open = true;
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => panel.scrollIntoView({ block: 'start', behavior: 'instant' }));
    }
    revealStation();
    window.addEventListener('hashchange', revealStation);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('hashchange', revealStation);
    };
  }, []);
  return null;
}
