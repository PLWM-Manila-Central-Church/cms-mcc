import { useId, useLayoutEffect, useRef, useState } from 'react';
import { strandPath } from '../../helix';
import C from '../../theme';

const WIDTH = 120;
const PERIOD = 520;
const AMPLITUDE = 45;
const RUNG_INTERVAL = 33;

export default function HelixSpine() {
  const geometryId = useId();
  const spine = useRef(null);
  const [height, setHeight] = useState(1000);

  useLayoutEffect(() => {
    const track = spine.current.parentElement;
    const update = () => {
      if (track.clientHeight) setHeight(track.clientHeight);
    };
    update();
    if (typeof ResizeObserver !== 'function') {
      window.addEventListener('resize', update);
      return () => window.removeEventListener('resize', update);
    }
    const observer = new ResizeObserver(update);
    observer.observe(track);
    return () => observer.disconnect();
  }, []);

  const options = { height, width: WIDTH, amplitude: AMPLITUDE, period: PERIOD };
  const firstStrand = strandPath(options);
  const secondStrand = strandPath({ ...options, phase: Math.PI });
  const rungs = Array.from({ length: Math.floor(height / RUNG_INTERVAL) }, (_, index) => {
    const y = index * RUNG_INTERVAL + RUNG_INTERVAL / 2;
    const gap = AMPLITUDE * Math.sin((y / PERIOD) * 2 * Math.PI);
    return <line key={y} stroke="#b2dcfc96" strokeWidth="1" vectorEffect="non-scaling-stroke" x1={WIDTH / 2 - gap} x2={WIDTH / 2 + gap} y1={y} y2={y} />;
  });

  return (
    <svg
      ref={spine}
      className="v2-helix"
      viewBox={`0 0 ${WIDTH} ${height}`}
      preserveAspectRatio="none"
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        <g id={geometryId}>
          {rungs}
          <path fill="none" stroke={C.sky} strokeWidth="2" vectorEffect="non-scaling-stroke" d={firstStrand} />
          <path fill="none" stroke="#7e9aca" strokeWidth="2" vectorEffect="non-scaling-stroke" d={secondStrand} />
        </g>
      </defs>
      <use className="v2-helix-quiet" href={`#${geometryId}`} />
      <use className="v2-helix-traced" href={`#${geometryId}`} />
    </svg>
  );
}
