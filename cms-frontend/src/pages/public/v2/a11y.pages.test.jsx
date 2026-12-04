import { describe, test, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import AppRoutes from '../../../routes/AppRoute';

vi.mock('../../../context/AuthContext', () => ({
  useAuth: () => ({ user: null, loading: false }),
}));

const ROUTES = [
  '/v2',
  '/v2/album',
  '/v2/introduction',
  '/v2/introduction/beliefs',
  '/v2/introduction/ci',
  '/v2/world-mission',
  '/v2/world-mission/status',
  '/v2/sermon',
  '/v2/watch',
  '/v2/sermon/latest',
  '/v2/sermon/sunday',
  '/v2/sermon/christian-life',
  '/v2/bible-seminar',
  '/v2/bible-seminar/adults',
];

describe('V2 accessibility across every public page', () => {
  beforeEach(() => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        json: async () => ({ data: { cellGroups: 19, upcomingEvents: [] } }),
      })
    );
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  test.each(ROUTES)('%s has one h1, a skip link and alt-covered images', async (route) => {
    render(
      <MemoryRouter initialEntries={[route]}>
        <AppRoutes />
      </MemoryRouter>
    );

    await screen.findAllByRole('heading', { level: 1 }, { timeout: 8000 });
    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1);

    expect(screen.getByRole('link', { name: /skip to content/i })).toHaveAttribute('href', '#v2-main');
    expect(screen.getByRole('main')).toHaveAttribute('id', 'v2-main');

    const images = Array.from(document.querySelectorAll('img'));
    images.forEach((image) => {
      const covered = image.hasAttribute('alt') || image.getAttribute('aria-hidden') === 'true';
      expect(covered).toBe(true);
    });
  });
});
