import { describe, test, expect } from 'vitest';
import { floatFor } from './layout';

describe('floatFor', () => {
  test('stays inside the declared bounds', () => {
    const years = [2003, 2007, 2011, 2016, 2020, 2024, 2026];
    years.forEach((year) => {
      for (let index = 0; index < 3; index += 1) {
        const { dx, dy, rot } = floatFor(year, index);
        expect(dx).toBeGreaterThanOrEqual(-50);
        expect(dx).toBeLessThanOrEqual(50);
        expect(dy).toBeGreaterThanOrEqual(-60);
        expect(dy).toBeLessThanOrEqual(60);
        expect(rot).toBeGreaterThanOrEqual(-6);
        expect(rot).toBeLessThanOrEqual(6);
      }
    });
  });

  test('is deterministic', () => {
    expect(floatFor(2011, 1)).toEqual(floatFor(2011, 1));
  });

  test('differs between years and between positions', () => {
    const a = floatFor(2011, 0);
    const b = floatFor(2012, 0);
    const c = floatFor(2011, 1);
    const same = (x, y) => x.dx === y.dx && x.dy === y.dy && x.rot === y.rot;
    expect(same(a, b)).toBe(false);
    expect(same(a, c)).toBe(false);
  });

  test('calms down on mobile', () => {
    const desktop = floatFor(2019, 2);
    const mobile = floatFor(2019, 2, { mobile: true });
    expect(Math.abs(mobile.dx)).toBeLessThanOrEqual(Math.abs(desktop.dx) / 2 + 0.51);
    expect(mobile.rot).toBe(0);
  });
});
