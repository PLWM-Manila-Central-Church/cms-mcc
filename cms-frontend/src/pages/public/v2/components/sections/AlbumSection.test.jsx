import { describe, test, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import AlbumSection from './AlbumSection';

describe('AlbumSection', () => {
  test('shows the congregation and candlelight photographs and links to the archive', () => {
    render(
      <MemoryRouter>
        <AlbumSection />
      </MemoryRouter>
    );

    expect(screen.getAllByRole('img')).toHaveLength(2);
    expect(screen.getByRole('link', { name: /explore praise night/i })).toHaveAttribute(
      'href',
      '/v2/album'
    );
  });

  test('names the event and its theme', () => {
    render(
      <MemoryRouter>
        <AlbumSection />
      </MemoryRouter>
    );
    expect(screen.getByRole('heading', { level: 2, name: /praise night/i })).toBeInTheDocument();
    expect(screen.getByText(/wilderness/i)).toBeInTheDocument();
  });
});
