import { describe, test, expect } from 'vitest';
import { shardAt, gridFor, nextQuality, QUALITY } from './shatter';

describe('gridFor', () => {
  test('high quality is 14x9, low is 8x5', () => {
    expect(gridFor('high')).toEqual({ cols: 14, rows: 9 });
    expect(gridFor('low')).toEqual({ cols: 8, rows: 5 });
    expect(QUALITY.high.cols * QUALITY.high.rows).toBe(126);
  });

  test('falls back to high for unknown quality', () => {
    expect(gridFor('nonsense')).toEqual(QUALITY.high);
  });
});

describe('shardAt', () => {
  test('at rest nothing has moved and nothing is transparent', () => {
    const out = shardAt({ seed: 12345, p: 0 });
    expect(out.dx).toBe(0);
    expect(out.dy).toBe(0);
    expect(out.rot).toBe(0);
    expect(out.alpha).toBe(1);
  });

  test('is a pure function of seed and progress', () => {
    expect(shardAt({ seed: 7, p: 0.42 })).toEqual(shardAt({ seed: 7, p: 0.42 }));
  });

  test('different seeds take different paths', () => {
    const a = shardAt({ seed: 1, p: 0.5 });
    const b = shardAt({ seed: 2, p: 0.5 });
    expect(a.dx === b.dx && a.dy === b.dy).toBe(false);
  });

  test('falls and fades monotonically', () => {
    const mid = shardAt({ seed: 99, p: 0.5 });
    const late = shardAt({ seed: 99, p: 0.9 });
    expect(late.dy).toBeGreaterThan(mid.dy);
    expect(late.alpha).toBeLessThan(mid.alpha);
    expect(shardAt({ seed: 99, p: 1 }).alpha).toBeCloseTo(0, 6);
  });

  test('clamps progress outside 0..1', () => {
    expect(shardAt({ seed: 5, p: -1 }).alpha).toBe(1);
    expect(shardAt({ seed: 5, p: 4 }).alpha).toBeCloseTo(0, 6);
  });
});

describe('nextQuality', () => {
  test('drops to low when frames get expensive', () => {
    expect(nextQuality('high', 30)).toBe('low');
    expect(nextQuality('high', 18)).toBe('high');
  });

  test('recovers only with clear headroom', () => {
    expect(nextQuality('low', 11)).toBe('high');
    expect(nextQuality('low', 20)).toBe('low');
  });
});