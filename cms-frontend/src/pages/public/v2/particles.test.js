import { describe, test, expect } from 'vitest';
import { particleAt, seedFrom, pickPalette } from './particles';

describe('particleAt', () => {
  const origin = { x: 100, y: 200 };
  const velocity = { x: 40, y: -60 };
  const gravity = 120;

  test('t=0 sits at the origin, fully opaque', () => {
    const p = particleAt({ origin, velocity, gravity, t: 0 });
    expect(p.x).toBe(100);
    expect(p.y).toBe(200);
    expect(p.alpha).toBe(1);
    expect(p.scale).toBe(1);
  });

  test('follows origin + v t + 0.5 g t^2', () => {
    const t = 0.5;
    const p = particleAt({ origin, velocity, gravity, t });
    expect(p.x).toBeCloseTo(100 + 40 * t, 6);
    expect(p.y).toBeCloseTo(200 + -60 * t + 0.5 * gravity * t * t, 6);
  });

  test('alpha and scale fall off', () => {
    const p = particleAt({ origin, velocity, gravity, t: 0.5 });
    expect(p.alpha).toBeCloseTo(Math.pow(0.5, 1.2), 6);
    expect(p.scale).toBeCloseTo(1 - 0.65 * 0.5, 6);
  });

  test('is a pure function: identical inputs, identical output', () => {
    const a = particleAt({ origin, velocity, gravity, t: 0.37 });
    const b = particleAt({ origin, velocity, gravity, t: 0.37 });
    expect(a).toEqual(b);
  });
});

describe('seedFrom', () => {
  test('is stable and year-sensitive', () => {
    expect(seedFrom(2011, 0)).toBe(seedFrom(2011, 0));
    expect(seedFrom(2011, 0)).not.toBe(seedFrom(2012, 0));
    expect(seedFrom(2011, 0)).not.toBe(seedFrom(2011, 1));
  });

  test('scatters adjacent particle indices across the photo', () => {
    // a weak hash put consecutive particles within ~1px of each other, so 70
    // particles painted as three pixels; the x fraction must spread widely.
    const fractions = Array.from({ length: 12 }, (_, i) => (seedFrom(2024, i) % 997) / 997);
    const spread = Math.max(...fractions) - Math.min(...fractions);
    expect(spread).toBeGreaterThan(0.5);
    expect(new Set(fractions.map((f) => Math.round(f * 100))).size).toBeGreaterThan(6);
  });
});

describe('pickPalette', () => {
  const pixels = Array.from({ length: 300 }, (_, i) => [i % 256, (i * 3) % 256, (i * 7) % 256]);

  test('returns the requested number of hex colours', () => {
    const palette = pickPalette(pixels, 90);
    expect(palette).toHaveLength(90);
    palette.forEach((colour) => expect(colour).toMatch(/^#[0-9a-f]{6}$/));
  });

  test('spreads across the pixel list rather than clustering at the start', () => {
    const palette = pickPalette(pixels, 10);
    const unique = new Set(palette);
    expect(unique.size).toBeGreaterThan(5);
  });

  test('never returns more colours than pixels', () => {
    expect(pickPalette(pixels.slice(0, 4), 90)).toHaveLength(4);
  });
});
