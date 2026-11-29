import { describe, test, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import FilmBand from './FilmBand';

describe('FilmBand', () => {
  test('shows the runtime caption and a labelled play control', () => {
    const { container } = render(<FilmBand />);
    expect(screen.getByText(/3:42/)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /watch the 2026 bible retreat film/i })).toBeInTheDocument();
    expect(container.querySelector('.v2-film-play img').src).toContain('/vi/VBoIr2mvedM/');
  });

  test('opens the film dialog on click', async () => {
    render(<FilmBand />);
    await userEvent.click(screen.getByRole('button', { name: /watch the 2026 bible retreat film/i }));
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    expect(document.querySelector('iframe').src).toContain('VBoIr2mvedM');
  });
});
