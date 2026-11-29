import { describe, test, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import IndexRow from './IndexRow';

describe('IndexRow', () => {
  test('is a link carrying title and description', () => {
    render(
      <MemoryRouter>
        <IndexRow title="Sunday Sermon" desc="Messages preached every Sunday" href="/v2/sermon/sunday" />
      </MemoryRouter>
    );

    const link = screen.getByRole('link', { name: /sunday sermon/i });
    expect(link).toHaveAttribute('href', '/v2/sermon/sunday');
    expect(screen.getByText(/messages preached every sunday/i)).toBeInTheDocument();
  });

  test('can render a trailing meta line without breaking the accessible name', () => {
    render(
      <MemoryRouter>
        <IndexRow title="Latest Sermon" desc="Updated weekly" href="/v2/sermon/latest" meta="Playlist" />
      </MemoryRouter>
    );
    expect(screen.getByRole('link', { name: /latest sermon.*updated weekly/i })).toBeInTheDocument();
    expect(screen.getByText('Playlist')).toBeInTheDocument();
  });
});
