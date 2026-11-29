import { seedFrom } from './particles';

/** Cheap integer mixer so adjacent seeds land far apart. */
const mix = (value) => {
  let x = value >>> 0;
  x ^= x >>> 16;
  x = Math.imul(x, 0x7feb352d);
  x ^= x >>> 15;
  x = Math.imul(x, 0x846ca68b);
  x ^= x >>> 16;
  return x >>> 0;
};

/**
 * Deterministic "floating album" placement: irregular to the eye, identical on
 * every load. Mobile halves the drift and drops rotation entirely.
 */
export function floatFor(year, index, { mobile = false } = {}) {
  const seed = seedFrom(year, index);
  const dx = (mix(seed) % 61) - 30;
  const dy = (mix(seed + 7) % 81) - 40;
  const rot = ((mix(seed + 13) % 71) - 35) / 10;

  if (mobile) {
    return { dx: Math.round(dx / 2), dy: Math.round(dy / 2), rot: 0 };
  }
  return { dx, dy, rot };
}
