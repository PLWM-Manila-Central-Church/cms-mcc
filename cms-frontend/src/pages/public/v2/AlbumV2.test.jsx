import { describe, test, expect } from 'vitest';
import { fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import AlbumV2 from './AlbumV2';

function renderAlbum() {
  return render(<MemoryRouter initialEntries={['/v2/album']}><AlbumV2 /></MemoryRouter>);
}

describe('AlbumV2', () => {
  test('renders each year in order with one cover and a year picker', () => {
    const { container } = renderAlbum();
    const chapters = container.querySelectorAll('.v2-ychapter');
    expect(chapters).toHaveLength(23);
    expect(chapters[0].id).toBe('year-2026');
    expect(chapters[22].id).toBe('year-2003');
    expect(screen.getByRole('combobox', { name: 'Jump to year' })).toHaveValue('2026');
    expect(container.querySelector('.v2-backdrop')).toHaveAttribute('aria-hidden', 'true');
    expect(container.querySelector('canvas')).toBeNull();
    for (const chapter of chapters) {
      const images = chapter.querySelectorAll('img');
      expect(images).toHaveLength(1);
      expect(images[0]).toHaveAttribute('width');
      expect(images[0]).toHaveAttribute('height');
    }
  });

  test('opens the selected gallery, navigates its photos, and restores focus', () => {
    renderAlbum();
    const trigger = screen.getByRole('button', { name: 'View photos from 2026' });
    fireEvent.click(trigger);
    const dialog = within(screen.getByRole('dialog', { name: 'Praise Night 2026' }));
    expect(dialog.getAllByRole('button', { name: /^View photo / })).toHaveLength(22);

    fireEvent.click(dialog.getByRole('button', { name: 'View photo 1' }));
    expect(dialog.getByRole('img')).toHaveAttribute('draggable', 'false');
    fireEvent.keyDown(dialog.getByRole('status'), { key: 'ArrowRight' });
    expect(dialog.getByRole('status')).toHaveTextContent('Photo 2 of 22');
    fireEvent.keyDown(dialog.getByRole('status'), { key: 'Escape' });
    expect(dialog.getByRole('button', { name: 'View photo 1' })).toHaveFocus();
    fireEvent.click(dialog.getByRole('button', { name: 'Close' }));
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(trigger).toHaveFocus();
  });

  test('includes the single photo year and construction collection', () => {
    renderAlbum();
    fireEvent.click(screen.getByRole('button', { name: 'View photos from 2003' }));
    const year = within(screen.getByRole('dialog', { name: 'Praise Night 2003' }));
    expect(year.getAllByRole('button', { name: /^View photo / })).toHaveLength(1);
    fireEvent.click(year.getByRole('button', { name: 'Close' }));

    fireEvent.click(screen.getByRole('button', { name: 'Open EXT Building Construction' }));
    const collection = within(screen.getByRole('dialog', { name: 'EXT Building Construction' }));
    expect(collection.getAllByRole('button', { name: /^View photo / })).toHaveLength(55);
  });
});
