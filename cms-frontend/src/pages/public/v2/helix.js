/**
 * Pure geometry for the double-helix spine. No DOM, so it can be tested and
 * recomputed on resize without touching React.
 */

const round = (n) => Math.round(n * 100) / 100;

export function strandPath({
  height,
  width = 220,
  amplitude = 52,
  period = 560,
  phase = 0,
  step = 14,
} = {}) {
  const centre = width / 2;
  const points = [];
  for (let y = 0; y <= height; y += step) {
    const x = centre + amplitude * Math.sin((y / period) * Math.PI * 2 + phase);
    points.push([round(x), round(y)]);
  }
  if (points[points.length - 1][1] !== height) {
    const x = centre + amplitude * Math.sin((height / period) * Math.PI * 2 + phase);
    points.push([round(x), round(height)]);
  }
  return points.map(([x, y], index) => `${index === 0 ? 'M' : 'L'} ${x} ${y}`).join(' ');
}

export function rungPositions({ height, period = 560, width = 220, amplitude = 52 } = {}) {
  const centre = width / 2;
  const rungs = [];
  for (let y = 0; y <= height; y += period / 2) {
    const angle = (y / period) * Math.PI * 2;
    rungs.push({
      y: round(y),
      x1: round(centre + amplitude * Math.sin(angle)),
      x2: round(centre + amplitude * Math.sin(angle + Math.PI)),
    });
  }
  return rungs;
}

export function chapterOffsets(chapters = []) {
  let top = 0;
  return chapters.map((chapter) => {
    const entry = { ...chapter, top };
    top += chapter.height || 0;
    return entry;
  });
}
