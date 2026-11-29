import { describe, test, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, renderHook, act } from '@testing-library/react';
import { useReducedMotion, useInView, useCountUp, useSpotlight } from './motion';

function mockMatchMedia(matches) {
  window.matchMedia = vi.fn().mockImplementation((query) => ({
    matches,
    media: query,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    addListener: vi.fn(),
    removeListener: vi.fn(),
  }));
}

let ioCallback;
class FakeIO {
  constructor(cb) {
    ioCallback = cb;
  }
  observe() {}
  disconnect() {}
  unobserve() {}
}

describe('motion hooks', () => {
  beforeEach(() => {
    mockMatchMedia(false);
    global.IntersectionObserver = FakeIO;
  });

  afterEach(() => {
    vi.restoreAllMocks();
    ioCallback = undefined;
  });

  test('useReducedMotion reflects the media query', () => {
    mockMatchMedia(true);
    const { result } = renderHook(() => useReducedMotion());
    expect(result.current).toBe(true);
  });

  test('useInView flips true when the observer reports intersection', () => {
    function Probe() {
      const [ref, inView] = useInView();
      return <div ref={ref} data-testid="probe" data-inview={String(inView)} />;
    }
    const { getByTestId } = render(<Probe />);
    expect(getByTestId('probe').getAttribute('data-inview')).toBe('false');

    act(() => {
      ioCallback([{ isIntersecting: true }]);
    });

    expect(getByTestId('probe').getAttribute('data-inview')).toBe('true');
  });

  test('useCountUp returns the target instantly when disabled', () => {
    const { result } = renderHook(() => useCountUp(108, { enabled: false }));
    expect(result.current).toBe(108);
  });

  test('useCountUp returns the target instantly under reduced motion', () => {
    mockMatchMedia(true);
    const { result } = renderHook(() => useCountUp(60));
    expect(result.current).toBe(60);
  });

  test('useSpotlight writes CSS variables and cleans up', () => {
    vi.spyOn(global, 'requestAnimationFrame').mockImplementation((cb) => {
      cb(0);
      return 1;
    });
    const el = document.createElement('div');
    el.getBoundingClientRect = () => ({ left: 0, top: 0, width: 200, height: 100 });
    document.body.appendChild(el);
    const ref = { current: el };

    renderHook(() => useSpotlight(ref));
    act(() => {
      el.dispatchEvent(new MouseEvent('pointermove', { clientX: 50, clientY: 25 }));
    });

    expect(el.style.getPropertyValue('--spot-x')).toBe('25%');
    expect(el.style.getPropertyValue('--spot-y')).toBe('25%');
    el.remove();
  });
});
