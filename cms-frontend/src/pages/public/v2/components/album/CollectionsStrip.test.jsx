import { describe, test, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import CollectionsStrip from './CollectionsStrip';

const collections = [
  {
    id: 'construction',
    title: 'EXT Building Construction',
    year: 2023,
    photos: [
      { file: 'a-1200.webp', src: '/album/collections/construction/a-1200.webp', width: 1200, height: 900, alt: 'Construction — photograph 1' },
      { file: 'b-1200.webp', src: '/album/collections/construction/b-1200.webp', width: 1200, height: 900, alt: 'Construction — photograph 2' },
    ],
  },
];

describe('CollectionsStrip', () => {
  test('renders one card per collection with its cover and count', () => {
    render(<CollectionsStrip collections={collections} onOpen={() => {}} />);

    expect(screen.getByRole('heading', { name: /other collections/i })).toBeInTheDocument();
    expect(screen.getByText('EXT Building Construction')).toBeInTheDocument();
    expect(screen.getByText(/2 photos/)).toBeInTheDocument();
    expect(document.querySelectorAll('img')).toHaveLength(1);
  });

  test('opens the collection lightbox', async () => {
    const onOpen = vi.fn();
    render(<CollectionsStrip collections={collections} onOpen={onOpen} />);

    await userEvent.click(screen.getByRole('button', { name: /open ext building construction/i }));
    expect(onOpen).toHaveBeenCalledWith(
      expect.objectContaining({ id: 'construction' }),
      screen.getByRole('button', { name: /open ext building construction/i })
    );
  });

  test('renders nothing when there are no collections', () => {
    const { container } = render(<CollectionsStrip collections={[]} onOpen={() => {}} />);
    expect(container.querySelector('.v2-collections')).toBeNull();
  });
});
