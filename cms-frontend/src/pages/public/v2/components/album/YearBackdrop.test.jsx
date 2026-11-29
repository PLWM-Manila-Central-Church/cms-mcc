import { describe, test, expect, vi, afterEach } from 'vitest';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import PhotoStage from './PhotoStage';
import YearBackdrop, { useAlbumScene } from './YearBackdrop';

const albums = [
  {
    key: 'year-2026',
    year: 2026,
    photos: [
      { src: '/2026-cover.webp', alt: 'Praise Night congregation' },
      { src: '/2026-a.webp' },
      { src: '/2026-b.webp' },
    ],
  },
  { key: 'year-2024', year: 2024, photos: [{ src: '/2024.webp', alt: 'Praise Night choir' }] },
  { key: 'year-2023', year: 2023, photos: [{ src: '/2023.webp' }, { src: '/missing.webp' }] },
];

function Scene({ activeKey, onOpen }) {
  const scene = useAlbumScene(albums, activeKey);
  return (
    <>
      <YearBackdrop scene={scene} />
      <PhotoStage scene={scene} activeAlbum={albums.find(({ key }) => key === activeKey)} onOpen={onOpen} />
    </>
  );
}

const backdropOf = (container) => container.querySelector('.v2-backdrop [data-front="true"] img');
const coverOf = (container) => container.querySelector('.v2-stage-layer[data-front="true"] img');

describe('Album photo scene', () => {
  afterEach(() => vi.unstubAllGlobals());

  test('keeps the cover and backdrop in sync and reuses the backdrop for a revisited year', async () => {
    vi.stubGlobal('Image', class { decode() { return Promise.resolve(); } });
    const { container, rerender } = render(<Scene activeKey="year-2026" />);
    expect(container.querySelector('.v2-backdrop')).toHaveAttribute('aria-hidden', 'true');
    await waitFor(() => expect(coverOf(container)).toHaveAttribute('src', '/2026-cover.webp'));
    const firstBackdrop = backdropOf(container).getAttribute('src');
    expect(['/2026-a.webp', '/2026-b.webp']).toContain(firstBackdrop);

    rerender(<Scene activeKey="year-2024" />);
    await waitFor(() => expect(coverOf(container)).toHaveAttribute('src', '/2024.webp'));
    expect(backdropOf(container)).toHaveAttribute('src', '/2024.webp');
    rerender(<Scene activeKey="year-2026" />);
    await waitFor(() => expect(coverOf(container)).toHaveAttribute('src', '/2026-cover.webp'));
    expect(backdropOf(container)).toHaveAttribute('src', firstBackdrop);
  });

  test('waits for both photos and discards a slow scene after the visitor scrolls past it', async () => {
    const finish = new Map();
    vi.stubGlobal('Image', class {
      decode() {
        return this.src.startsWith('/2026')
          ? new Promise((resolve) => finish.set(this.src, resolve))
          : Promise.resolve();
      }
    });

    const onOpen = vi.fn();
    const { container, rerender } = render(<Scene activeKey="year-2024" onOpen={onOpen} />);
    await waitFor(() => expect(coverOf(container)).toHaveAttribute('src', '/2024.webp'));
    rerender(<Scene activeKey="year-2026" onOpen={onOpen} />);
    await act(async () => finish.get('/2026-cover.webp')());
    expect(coverOf(container)).toHaveAttribute('src', '/2024.webp');
    expect(backdropOf(container)).toHaveAttribute('src', '/2024.webp');
    const trigger = screen.getByRole('button', { name: 'View photos from 2024' });
    fireEvent.click(trigger);
    expect(onOpen).toHaveBeenCalledWith(albums[1], trigger);

    rerender(<Scene activeKey="year-2023" />);
    await waitFor(() => expect(coverOf(container)).toHaveAttribute('src', '/2023.webp'));
    await act(async () => {
      for (const [src, resolve] of finish) {
        if (src !== '/2026-cover.webp') resolve();
      }
    });
    expect(coverOf(container)).toHaveAttribute('src', '/2023.webp');
    expect(backdropOf(container)).toHaveAttribute('src', '/missing.webp');
  });

  test('keeps the cover usable if the backdrop fails', async () => {
    vi.stubGlobal('Image', class {
      decode() {
        return this.src === '/missing.webp' ? Promise.reject(new Error('missing')) : Promise.resolve();
      }
    });
    const { container } = render(<Scene activeKey="year-2023" />);
    await waitFor(() => expect(coverOf(container)).toHaveAttribute('src', '/2023.webp'));
    expect(container.querySelector('.v2-backdrop')).toHaveAttribute('data-backdrop-key', 'year-2023');
    expect(backdropOf(container)).toBeNull();
    expect(screen.getByRole('button', { name: 'View photos from 2023' })).toBeInTheDocument();
  });
});
