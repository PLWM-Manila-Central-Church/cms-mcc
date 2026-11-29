import { describe, test, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import VideoLightbox from './VideoLightbox';

describe('VideoLightbox', () => {
  test('no iframe exists until the film is opened', () => {
    const { rerender } = render(<VideoLightbox open={false} onClose={() => {}} />);
    expect(document.querySelector('iframe')).toBeNull();

    rerender(<VideoLightbox open onClose={() => {}} />);
    const frame = document.querySelector('iframe');
    expect(frame).not.toBeNull();
    expect(frame.src).toContain('VBoIr2mvedM');
  });

  test('exposes an accessible modal dialog', () => {
    render(<VideoLightbox open onClose={() => {}} />);
    const dialog = screen.getByRole('dialog');
    expect(dialog).toHaveAttribute('aria-modal', 'true');
    expect(dialog).toHaveAccessibleName(/2026 Bible Retreat/);
  });

  test('Escape closes the film', () => {
    const onClose = vi.fn();
    render(<VideoLightbox open onClose={onClose} />);
    fireEvent.keyDown(screen.getByRole('dialog'), { key: 'Escape' });
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  test('restores page scroll on unmount', () => {
    const { unmount } = render(<VideoLightbox open onClose={() => {}} />);
    expect(document.documentElement.style.overflowY).toBe('hidden');
    unmount();
    expect(document.documentElement.style.overflowY).toBe('');
  });
});
