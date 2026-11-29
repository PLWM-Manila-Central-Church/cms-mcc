/**
 * Glass-shatter geometry. Pure functions of (seed, scroll progress) so the
 * photograph reassembles exactly when scrolled back.
 */

export const QUALITY = {
  high: { cols: 14, rows: 9 },
  low: { cols: 8, rows: 5 },
};

export function gridFor(quality) {
  return QUALITY[quality] || QUALITY.high;
}

const clamp01 = (value) => Math.min(1, Math.max(0, value));

export function shardAt({ seed, p }) {
  const t = clamp01(p);

  const angle = ((seed % 360) / 180) * Math.PI;
  const speed = 60 + ((seed >> 8) % 140);
  const vx = Math.cos(angle) * speed;
  const vy = Math.sin(angle) * speed * 0.6 + 40;
  const gravity = 320;

  const spin = ((seed % 61) - 30) / 10;

  return {
    dx: vx * t || 0,
    dy: vy * t + 0.5 * gravity * t * t || 0,
    rot: spin * t || 0,
    alpha: Math.pow(1 - t, 1.2),
    scale: 1 - 0.15 * t,
  };
}

/**
 * Adaptive density: measured frame time decides how many shards we can afford.
 * Hysteresis (24ms down, 14ms up) stops it flapping between levels.
 */
export function nextQuality(current, frameMs) {
  if (frameMs > 24 && current === 'high') return 'low';
  if (frameMs < 14 && current === 'low') return 'high';
  return current;
}
