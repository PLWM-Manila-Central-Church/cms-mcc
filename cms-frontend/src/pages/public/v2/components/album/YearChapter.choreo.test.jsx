import { useRef } from 'react';
import { afterEach, describe, expect, test, vi } from 'vitest';
import { act, fireEvent, render } from '@testing-library/react';
import useAlbumJourney from './useAlbumJourney';

function Journey({ reduced = false }) {
  const archive = useRef(null);
  const timeline = useRef(null);
  const active = useAlbumJourney(archive, timeline, 'year-2026', reduced);
  return (
    <div id="archive" ref={archive} data-active={active}>
      <div id="track" ref={timeline}>
        <div id="year-2026" data-album-chapter="year-2026" />
        <div id="year-2024" data-album-chapter="year-2024" />
      </div>
    </div>
  );
}

describe('Album scroll choreography', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  test('updates the backdrop drift, cover fades, and active year together', () => {
    let offset = 0;
    let frame;
    vi.stubGlobal('innerHeight', 800);
    vi.stubGlobal('scrollY', 0);
    vi.stubGlobal('requestAnimationFrame', (callback) => { frame = callback; return 1; });
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function () {
      const top = (this.id === 'year-2024' ? 720 : 300) - offset;
      const height = this.id === 'track' ? 840 : 420;
      return { top, bottom: top + height, height };
    });
    const { container } = render(<Journey />);
    const track = container.querySelector('#archive');
    act(() => frame());
    const before = parseFloat(track.style.getPropertyValue('--v2-backdrop-drift'));

    offset = 500;
    window.scrollY = offset;
    fireEvent.scroll(window);
    act(() => frame());
    expect(track).toHaveAttribute('data-active', 'year-2024');
    expect(parseFloat(track.style.getPropertyValue('--v2-backdrop-drift'))).toBeLessThan(before);
    expect(container.querySelector('#year-2026').style.getPropertyValue('--v2-cover-opacity')).toBe('0.580');

    offset = 0;
    window.scrollY = offset;
    fireEvent.scroll(window);
    act(() => frame());
    expect(track).toHaveAttribute('data-active', 'year-2026');
    expect(parseFloat(track.style.getPropertyValue('--v2-backdrop-drift'))).toBe(before);
  });

  test('does not set motion styles when the visitor prefers reduced motion', () => {
    let frame;
    vi.stubGlobal('requestAnimationFrame', (callback) => { frame = callback; return 1; });
    const { container } = render(<Journey reduced />);
    act(() => frame());
    expect(container.querySelector('#archive').style.getPropertyValue('--v2-backdrop-drift')).toBe('');
    expect(container.querySelector('#year-2026').style.getPropertyValue('--v2-cover-opacity')).toBe('');
  });
});
