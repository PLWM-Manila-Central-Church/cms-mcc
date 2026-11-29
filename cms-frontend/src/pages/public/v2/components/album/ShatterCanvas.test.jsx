import { describe, test, expect, vi, beforeEach, afterEach } from 'vitest';
import { render } from '@testing-library/react';
import ShatterCanvas from './ShatterCanvas';

const makeChapter = (top, height = 600) => {
  const section = document.createElement('section');
  section.className = 'v2-ychapter';
  section.id = 'year-2024';
  const cluster = document.createElement('div');
  cluster.className = 'v2-cluster';
  const figure = document.createElement('figure');
  figure.className = 'v2-cluster-lead';
  const img = document.createElement('img');
  img.src = '/album/2024/a-1200.webp';
  figure.appendChild(img);
  cluster.appendChild(figure);
  section.appendChild(cluster);
  section.getBoundingClientRect = () => ({
    top,
    bottom: top + height,
    height,
    left: 100,
    width: 600,
    right: 700,
    x: 100,
    y: top,
    toJSON: () => ({}),
  });
  return section;
};

const stubCanvas = () => {
  const draw = {
    clearRect: vi.fn(),
    save: vi.fn(),
    restore: vi.fn(),
    translate: vi.fn(),
    rotate: vi.fn(),
    drawImage: vi.fn(),
    fillRect: vi.fn(),
    setTransform: vi.fn(),
  };
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockImplementation(() => ({
    ...draw,
    set fillStyle(v) {},
    set globalAlpha(v) {},
  }));
  return draw;
};

describe('ShatterCanvas', () => {
  let frames;
  let ctx;

  beforeEach(() => {
    frames = [];
    ctx = stubCanvas();
    vi.spyOn(window, 'requestAnimationFrame').mockImplementation((cb) => {
      frames.push(cb);
      return frames.length;
    });
    vi.spyOn(window, 'cancelAnimationFrame').mockImplementation(() => {});
    window.devicePixelRatio = 3;
  });

  afterEach(() => {
    vi.restoreAllMocks();
    document.body.innerHTML = '';
    delete window.__v2Shatter;
  });

  test('renders a decorative canvas with a 1.5x DPR cap', () => {
    const { container } = render(<ShatterCanvas />);
    const canvas = container.querySelector('canvas');
    expect(canvas).toHaveAttribute('aria-hidden', 'true');
    expect(canvas.width).toBe(Math.round(window.innerWidth * 1.5));
  });

  test('shatters the lead photo while its chapter leaves', () => {
    document.body.appendChild(makeChapter(-300));
    const { container } = render(<ShatterCanvas />);
    window.dispatchEvent(new Event('scroll'));
    expect(container.querySelector('canvas')).not.toBeNull();
    expect(frames.length).toBeGreaterThan(0);

    frames[0](16);
    expect(window.__v2Shatter.shards).toBeGreaterThan(0);
    expect(['high', 'low']).toContain(window.__v2Shatter.quality);
    expect(ctx.drawImage).toHaveBeenCalled();
  });

  test('stops when the chapter is gone', () => {
    const chapter = makeChapter(-300);
    document.body.appendChild(chapter);
    render(<ShatterCanvas />);
    window.dispatchEvent(new Event('scroll'));
    frames[0](16);

    chapter.getBoundingClientRect = () => ({
      top: -1200,
      bottom: -600,
      height: 600,
      left: 0,
      width: 600,
      right: 600,
      x: 0,
      y: -1200,
      toJSON: () => ({}),
    });
    // geometry is cached, so re-measure then draw again
    window.dispatchEvent(new Event('resize'));
    frames[frames.length - 1](32);
    expect(window.__v2Shatter.active).toBe(false);
  });

  test('renders nothing under reduced motion', () => {
    vi.stubGlobal(
      'matchMedia',
      vi.fn().mockImplementation((q) => ({
        matches: /prefers-reduced-motion/.test(q),
        media: q,
        addEventListener: () => {},
        removeEventListener: () => {},
      }))
    );
    const { container } = render(<ShatterCanvas />);
    expect(container.querySelector('canvas')).toBeNull();
    vi.unstubAllGlobals();
  });
});
