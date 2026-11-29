/**
 * Particle maths for the album bloom.
 * Every value is a pure function of scroll progress `t`, so scrolling back
 * reassembles the photograph exactly — no accumulated state, no time source.
 */

export function particleAt({ origin, velocity, gravity = 0, t }) {
  const clamped = Math.min(1, Math.max(0, t));
  return {
    x: origin.x + velocity.x * clamped,
    y: origin.y + velocity.y * clamped + 0.5 * gravity * clamped * clamped,
    alpha: Math.pow(1 - clamped, 1.2),
    scale: 1 - 0.65 * clamped,
  };
}

/** Avalanche mixer: adjacent inputs must land far apart, not one pixel apart. */
const mix = (value) => {
  let x = value >>> 0;
  x ^= x >>> 16;
  x = Math.imul(x, 0x7feb352d);
  x ^= x >>> 15;
  x = Math.imul(x, 0x846ca68b);
  x ^= x >>> 16;
  return x >>> 0;
};

/** Deterministic seed: same year and index always place the same particle. */
export function seedFrom(year, index) {
  return mix(year * 31 + index);
}

const toHex = (value) => Math.max(0, Math.min(255, Math.round(value))).toString(16).padStart(2, '0');

/** Spread `count` colours evenly across the sampled pixels. */
export function pickPalette(pixels, count) {
  if (!pixels.length || count <= 0) return [];
  if (pixels.length <= count) {
    return pixels.map(([r, g, b]) => `#${toHex(r)}${toHex(g)}${toHex(b)}`);
  }

  const step = pixels.length / count;
  const colours = [];
  for (let i = 0; i < count; i += 1) {
    const [r, g, b] = pixels[Math.floor(i * step)];
    colours.push(`#${toHex(r)}${toHex(g)}${toHex(b)}`);
  }
  return colours;
}
