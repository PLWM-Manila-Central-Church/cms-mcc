import { useLayoutEffect, useState } from 'react';

const clamp = (value) => Math.min(1, Math.max(0, value));

export default function useAlbumJourney(archive, timeline, firstKey, reduced, initialKey = firstKey) {
  const [activeKey, setActiveKey] = useState(initialKey);

  useLayoutEffect(() => {
    const host = archive.current;
    const rail = timeline.current;
    const chapters = [...host.querySelectorAll('[data-album-chapter]')];
    let current;
    let frame = 0;

    function update() {
      frame = 0;
      const height = window.innerHeight;
      const playhead = height * 0.5;
      const track = rail.getBoundingClientRect();
      const measurements = chapters.map((chapter) => chapter.getBoundingClientRect());

      let closest = Infinity;
      let nearest = firstKey;
      for (let i = 0; i < chapters.length; i++) {
        const bounds = measurements[i];
        if (!bounds.height) continue;
        const center = (bounds.top + bounds.bottom) / 2;
        const distance = Math.abs(center - playhead);
        if (distance < closest) {
          nearest = chapters[i].dataset.albumChapter;
          closest = distance;
        }
        if (!reduced && bounds.top < height && bounds.bottom > 0) {
          const falloff = clamp((distance - height * 0.17) / (height * 0.31));
          const fade = falloff * falloff * (3 - 2 * falloff);
          chapters[i].style.setProperty('--v2-cover-opacity', (1 - 0.42 * fade).toFixed(3));
        }
      }

      if (window.scrollY < 12) nearest = firstKey;
      if (!reduced && track.height > 0) {
        host.style.setProperty('--v2-backdrop-drift', `${Math.sin(track.top / 420).toFixed(3)}`);
      }

      if (nearest !== current) {
        current = nearest;
        setActiveKey(nearest);
      }
    }

    function schedule() {
      if (!frame) frame = requestAnimationFrame(update);
    }

    schedule();
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule);
    const observer = typeof ResizeObserver === 'function' ? new ResizeObserver(schedule) : null;
    observer?.observe(host);
    observer?.observe(rail);

    return () => {
      if (frame) cancelAnimationFrame(frame);
      observer?.disconnect();
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
    };
  }, [archive, timeline, firstKey, reduced]);

  return activeKey;
}
