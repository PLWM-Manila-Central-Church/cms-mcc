import { useEffect, useMemo, useRef, useState } from 'react';
import { seedFrom } from '../../particles';

const CARD_W = 220;
const CARD_H = 165;

const placeFor = (year, index, total, viewport) => {
  const seed = seedFrom(year, index + 101);
  const spread = Math.min(total, 22);
  const cols = spread > 14 ? 5 : spread > 8 ? 4 : 3;
  const col = index % cols;
  const row = Math.floor(index / cols);

  const cellW = (viewport.w - CARD_W * 1.2) / cols;
  const cellH = (viewport.h - 180) / Math.max(1, Math.ceil(spread / cols));

  return {
    x: 40 + col * cellW + (seed % 41),
    y: 96 + row * cellH * 0.82 + ((seed >> 6) % 31),
    rot: ((seed >> 3) % 13) - 6,
    scale: 0.86 + (((seed >> 9) % 30) / 100),
    z: seed % 1000,
  };
};

export default function ScatterView({ year, photos, onClose }) {
  const [viewport] = useState(() => ({
    w: typeof window === 'undefined' ? 1440 : window.innerWidth,
    h: typeof window === 'undefined' ? 900 : window.innerHeight,
  }));

  const initial = useMemo(
    () => photos.map((_, index) => placeFor(year, index, photos.length, viewport)),
    [year, photos, viewport]
  );

  const [cards, setCards] = useState(initial);
  const [lifted, setLifted] = useState(null);
  const tops = useRef(1000);
  const drag = useRef(null);
  const closeRef = useRef(null);

  useEffect(() => {
    closeRef.current?.focus();
    const onKey = (event) => {
      if (event.key === 'Escape') {
        if (lifted !== null) setLifted(null);
        else onClose();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [lifted, onClose]);

  const clamp = (value, max) => Math.max(-CARD_W / 3, Math.min(max - CARD_W / 3, value));

  const raise = (index) => {
    tops.current += 1;
    const z = tops.current;
    setCards((current) => current.map((card, i) => (i === index ? { ...card, z } : card)));
  };

  const onPointerDown = (index) => (event) => {
    event.currentTarget.setPointerCapture?.(event.pointerId);
    drag.current = { index, startX: event.clientX, startY: event.clientY, origin: cards[index] };
    raise(index);
  };

  const onPointerMove = (index) => (event) => {
    const state = drag.current;
    if (!state || state.index !== index) return;
    const nextX = clamp(state.origin.x + (event.clientX - state.startX), viewport.w);
    const nextY = clamp(state.origin.y + (event.clientY - state.startY), viewport.h);
    setCards((current) =>
      current.map((card, i) => (i === index ? { ...card, x: nextX, y: nextY } : card))
    );
  };

  const onPointerUp = () => {
    drag.current = null;
  };

  const onKeyDown = (index) => (event) => {
    const step = event.shiftKey ? 24 : 8;
    const moves = {
      ArrowLeft: [-step, 0],
      ArrowRight: [step, 0],
      ArrowUp: [0, -step],
      ArrowDown: [0, step],
    };
    if (moves[event.key]) {
      event.preventDefault();
      const [dx, dy] = moves[event.key];
      setCards((current) =>
        current.map((card, i) =>
          i === index
            ? { ...card, x: clamp(card.x + dx, viewport.w), y: clamp(card.y + dy, viewport.h) }
            : card
        )
      );
      return;
    }
    if (event.key === 'Enter' && lifted !== index) {
      event.preventDefault();
      setLifted(index);
    }
  };

  return (
    <div className="v2-scatter" role="dialog" aria-modal="true" aria-labelledby="v2-scatter-title">
      <header className="v2-scatter-head">
        <h2 id="v2-scatter-title">
          {year} · {photos.length} photographs
        </h2>
        <button ref={closeRef} type="button" className="v2-scatter-close" onClick={onClose}>
          Close
        </button>
      </header>

      <div className="v2-scatter-table">
        {photos.map((photo, index) => {
          const card = cards[index];
          const isLifted = lifted === index;
          return (
            <button
              key={photo.file}
              type="button"
              className={`v2-scatter-card${isLifted ? ' is-lifted' : ''}`}
              aria-label={`Photograph ${index + 1} of ${year}`}
              style={{
                left: `${card.x}px`,
                top: `${card.y}px`,
                zIndex: isLifted ? 9000 : card.z,
                width: isLifted ? CARD_W * 1.6 : CARD_W,
                transform: `rotate(${isLifted ? 0 : card.rot}deg) scale(${isLifted ? 1 : card.scale})`,
              }}
              onPointerDown={onPointerDown(index)}
              onPointerMove={onPointerMove(index)}
              onPointerUp={onPointerUp}
              onPointerCancel={onPointerUp}
              onDoubleClick={() => setLifted(index)}
              onKeyDown={onKeyDown(index)}
            >
              <img
                src={photo.src}
                width={photo.width}
                height={photo.height}
                alt={photo.alt}
                draggable="false"
                loading="lazy"
                decoding="async"
              />
            </button>
          );
        })}
      </div>
    </div>
  );
}
