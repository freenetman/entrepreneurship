'use client';

import { useEffect } from 'react';
import { learningStations } from '@/lib/learning-route';

/** Preserve existing links to a station when its native disclosure is collapsed. */
export function LearningAtlasNavigation() {
  useEffect(() => {
    let frame = 0;
    function revealStation() {
      // Cancel stale scroll work even when the new URL has no station hash.
      cancelAnimationFrame(frame);
      const station = learningStations.find(({ id }) => window.location.hash === `#${id}`);
      if (!station) return;
      const panel = document.getElementById(station.id);
      // An already visible station needs no forced scroll: let the browser
      // restore the user's position on Back/Forward.
      if (!(panel instanceof HTMLDetailsElement) || panel.open) return;
      panel.open = true;
      frame = requestAnimationFrame(() => {
        if (panel.isConnected && window.location.hash === `#${station.id}`) {
          panel.scrollIntoView({ block: 'start', behavior: 'instant' });
        }
      });
    }
    revealStation();
    window.addEventListener('hashchange', revealStation);
    window.addEventListener('popstate', revealStation);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('hashchange', revealStation);
      window.removeEventListener('popstate', revealStation);
    };
  }, []);
  return null;
}
