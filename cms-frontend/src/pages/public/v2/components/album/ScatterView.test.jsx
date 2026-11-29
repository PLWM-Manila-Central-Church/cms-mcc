import { describe, test, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import ScatterView from './ScatterView';
import { yearEntry } from '../../../../../data/archive';

const photos = yearEntry(2024).photos.slice(0, 6);

describe('ScatterView', () => {
  test('is a labelled dialog holding every photo of the year', () => {
    render(<ScatterView year={2024} photos={photos} onClose={() => {}} />);

    const dialog = screen.getByRole('dialog');
    expect(dialog).toHaveAttribute('aria-modal', 'true');
    expect(screen.getByRole('heading', { name: /2024 · 6 photographs/ })).toBeInTheDocument();
    expect(screen.getAllByRole('button', { name: /photograph \d of 2024/i })).toHaveLength(6);
  });

  test('placement is seeded and stable across renders', () => {
    const first = render(<ScatterView year={2024} photos={photos} onClose={() => {}} />);
    const [a] = first.container.querySelectorAll('.v2-scatter-card');
    const styleA = a.getAttribute('style');
    first.unmount();

    const second = render(<ScatterView year={2024} photos={photos} onClose={() => {}} />);
    const [b] = second.container.querySelectorAll('.v2-scatter-card');
    expect(b.getAttribute('style')).toBe(styleA);
  });

  test('cards are tilted rather than aligned', () => {
    const { container } = render(<ScatterView year={2024} photos={photos} onClose={() => {}} />);
    const rotations = [...container.querySelectorAll('.v2-scatter-card')].map((card) =>
      /rotate\((-?[\d.]+)deg\)/.exec(card.getAttribute('style'))?.[1]
    );
    expect(new Set(rotations).size).toBeGreaterThan(1);
  });

  test('dragging moves the card and lifting raises it', () => {
    const { container } = render(<ScatterView year={2024} photos={photos} onClose={() => {}} />);
    const card = container.querySelectorAll('.v2-scatter-card')[0];
    const before = Number(/left: (\d+)px/.exec(card.getAttribute('style'))[1]);

    fireEvent.pointerDown(card, { clientX: 100, clientY: 100, pointerId: 1 });
    fireEvent.pointerMove(card, { clientX: 160, clientY: 140, pointerId: 1 });
    fireEvent.pointerUp(card, { pointerId: 1 });

    const after = Number(/left: (\d+)px/.exec(card.getAttribute('style'))[1]);
    expect(after).toBeGreaterThan(before);
    expect(Number(/z-index: (\d+)/.exec(card.getAttribute('style'))[1])).toBeGreaterThan(1000);
  });

  test('keyboard nudges and Escape behaviour', () => {
    const onClose = vi.fn();
    const { container } = render(<ScatterView year={2024} photos={photos} onClose={onClose} />);
    const card = container.querySelectorAll('.v2-scatter-card')[0];
    const before = Number(/left: (\d+)px/.exec(card.getAttribute('style'))[1]);

    fireEvent.keyDown(card, { key: 'ArrowRight' });
    expect(Number(/left: (\d+)px/.exec(card.getAttribute('style'))[1])).toBe(before + 8);

    fireEvent.keyDown(window, { key: 'Escape' });
    expect(onClose).toHaveBeenCalledTimes(1);

    fireEvent.keyDown(card, { key: 'Enter' });
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});
