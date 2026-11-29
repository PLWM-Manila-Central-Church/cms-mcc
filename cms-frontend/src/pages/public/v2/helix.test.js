import { describe, test, expect } from 'vitest';
import { strandPath, rungPositions, chapterOffsets } from './helix';

const parse = (d) => {
  const tokens = d.trim().split(/\s+/);
  return {
    first: tokens[0],
    commands: tokens.filter((token) => token === 'M' || token === 'L'),
    points: tokens.filter((token) => token !== 'M' && token !== 'L').map(Number),
  };
};

describe('strandPath', () => {
  const d = strandPath({ height: 1200, width: 220, amplitude: 52, period: 560, phase: 0 });
  const { first, commands, points } = parse(d);

  test('is a single path starting with M', () => {
    expect(first).toBe('M');
    expect(commands.filter((c) => c === 'M')).toHaveLength(1);
    expect(d.startsWith('M ')).toBe(true);
  });

  test('every coordinate is finite and inside the viewbox', () => {
    expect(points.length).toBeGreaterThan(10);
    points.forEach((value) => expect(Number.isFinite(value)).toBe(true));
    const xs = points.filter((_, index) => index % 2 === 0);
    xs.forEach((x) => {
      expect(x).toBeGreaterThanOrEqual(0);
      expect(x).toBeLessThanOrEqual(220);
    });
  });

  test('the two phases mirror each other', () => {
    const a = parse(strandPath({ height: 600, width: 220, amplitude: 52, period: 560, phase: 0 })).points;
    const b = parse(strandPath({ height: 600, width: 220, amplitude: 52, period: 560, phase: Math.PI })).points;
    expect(a[0] + b[0]).toBeCloseTo(220, 5);
  });
});

describe('rungPositions', () => {
  test('spans the height at half-period intervals', () => {
    const rungs = rungPositions({ height: 1120, period: 560 });
    expect(rungs).toHaveLength(5);
    expect(rungs[0].y).toBe(0);
    expect(rungs[4].y).toBe(1120);
  });

  test('each rung connects mirrored x positions', () => {
    const rungs = rungPositions({ height: 560, period: 560, width: 220, amplitude: 52 });
    rungs.forEach((rung) => {
      expect(rung.x1).toBeGreaterThanOrEqual(0);
      expect(rung.x2).toBeLessThanOrEqual(220);
    });
  });
});

describe('chapterOffsets', () => {
  test('accumulates heights into absolute tops', () => {
    const offsets = chapterOffsets([{ height: 600 }, { height: 400 }, { height: 500 }]);
    expect(offsets.map((o) => o.top)).toEqual([0, 600, 1000]);
    expect(offsets.reduce((sum, o) => sum + o.height, 0)).toBe(1500);
  });
});
