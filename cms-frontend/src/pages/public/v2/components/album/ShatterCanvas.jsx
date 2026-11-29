import { useEffect, useRef } from 'react';
import { useReducedMotion } from '../../motion';
import { shardAt, gridFor, nextQuality } from '../../shatter';
import { seedFrom } from '../../particles';

const MAX_DPR = 1.5;

export default function ShatterCanvas({ selector = '.v2-ychapter' }) {
  const reduced = useReducedMotion();
  const ref = useRef(null);

  useEffect(() => {
    if (reduced) return undefined;
    const canvas = ref.current;
    const ctx = canvas?.getContext?.('2d');
    if (!canvas || !ctx) return undefined;

    // Cached layout: reading getBoundingClientRect per shard per frame forces
    // layout. Positions are measured once and only `top` is derived from scroll.
    const geometry = new Map();
    const bitmaps = new Map();
    let raf = 0;
    let quality = 'low';
    let roll = 16;
    let last = 0;

    const yearOf = (el) => Number((el.id.match(/\d{4}/) || [0])[0]);

    const measure = () => {
      geometry.clear();
      document.querySelectorAll(selector).forEach((el) => {
        const rect = el.getBoundingClientRect();
        geometry.set(el, {
          top: rect.top + window.scrollY,
          left: rect.left,
          width: rect.width,
          height: rect.height,
        });
      });
    };

    const prepare = (el) => {
      const year = yearOf(el);
      if (bitmaps.has(year)) return;
      bitmaps.set(year, null);

      const img = el.querySelector('.v2-cluster-lead img') || el.querySelector('img');
      if (!img) return;

      // Use the element itself right away so the first frame is never blank,
      // then upgrade to an ImageBitmap (cheaper per drawImage) when decoded.
      bitmaps.set(year, img);

      const ready = img.decode ? img.decode().catch(() => {}) : Promise.resolve();
      ready.then(() => {
        if (typeof createImageBitmap !== 'function') return;
        createImageBitmap(img)
          .then((bitmap) => bitmaps.set(year, bitmap))
          .catch(() => {});
      });
    };

    const size = () => {
      const dpr = Math.min(MAX_DPR, window.devicePixelRatio || 1);
      canvas.width = window.innerWidth * dpr;
      canvas.height = window.innerHeight * dpr;
      ctx.setTransform?.(dpr, 0, 0, dpr, 0, 0);
    };

    const draw = (now = 0) => {
      raf = 0;
      const delta = last ? now - last : 16;
      last = now;
      roll = roll * 0.8 + delta * 0.2;
      quality = nextQuality(quality, roll);

      const dpr = Math.min(MAX_DPR, window.devicePixelRatio || 1);
      ctx.clearRect(0, 0, canvas.width / dpr, canvas.height / dpr);

      const scrollY = window.scrollY;
      const vh = window.innerHeight;
      const { cols, rows } = gridFor(quality);
      const edges = quality === 'high';
      let drawn = 0;
      let preparing = false;

      for (const [el, box] of geometry) {
        const top = box.top - scrollY;
        const approaching = top < vh * 1.6 && top + box.height > -vh * 0.6;
        if (approaching && !bitmaps.has(yearOf(el))) {
          prepare(el);
          preparing = true;
        }

        if (top > vh || top + box.height < 0) continue;

        const p = Math.min(1, Math.max(0, -top / box.height));
        if (p <= 0.001 || p >= 0.999) continue;

        const year = yearOf(el);
        const source = bitmaps.get(year);
        if (!source) {
          prepare(el);
          continue;
        }

        const sw = box.width / cols;
        const sh = box.height / rows;

        for (let row = 0; row < rows; row += 1) {
          for (let col = 0; col < cols; col += 1) {
            const shard = shardAt({ seed: seedFrom(year, row * cols + col), p });
            const cx = box.left + col * sw + sw / 2 + shard.dx;
            const cy = top + row * sh + sh / 2 + shard.dy;

            if (cx < -sw || cx > window.innerWidth + sw || cy < -sh || cy > vh + sh) continue;

            ctx.save();
            ctx.globalAlpha = shard.alpha;
            ctx.translate(cx, cy);
            ctx.rotate((shard.rot * Math.PI) / 180);
            ctx.drawImage(source, col * sw, row * sh, sw, sh, -sw / 2, -sh / 2, sw, sh);
            ctx.fillStyle = 'rgba(255,255,255,0.28)';
            ctx.fillRect(-sw / 2, -sh / 2, sw, 1);
            ctx.fillRect(-sw / 2, -sh / 2, 1, sh);
            ctx.restore();

            drawn += 1;
          }
        }
      }

      if (drawn > 0 || preparing) raf = requestAnimationFrame(draw);

      window.__v2Shatter = {
        active: drawn > 0,
        shards: drawn,
        quality,
        fps: Math.round(1000 / Math.max(1, roll)),
        loop: Boolean(raf),
      };
    };

    const ensure = () => {
      if (!raf) raf = requestAnimationFrame(draw);
    };

    const onResize = () => {
      size();
      measure();
      ensure();
    };

    size();
    measure();
    // re-measure once images settle, since lazy images change chapter heights
    const settle = setTimeout(() => {
      measure();
      ensure();
    }, 900);

    window.addEventListener('scroll', ensure, { passive: true });
    window.addEventListener('resize', onResize);

    return () => {
      clearTimeout(settle);
      window.removeEventListener('scroll', ensure);
      window.removeEventListener('resize', onResize);
      if (raf) cancelAnimationFrame(raf);
    };
  }, [reduced, selector]);

  if (reduced) return null;

  return <canvas ref={ref} className="v2-particles v2-shatter" aria-hidden="true" />;
}
