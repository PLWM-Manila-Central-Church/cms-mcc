import { describe, test, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import AppRoutes from '../../../../routes/AppRoute';

vi.mock('../../../../context/AuthContext', () => ({
  useAuth: () => ({ user: null, loading: false }),
}));

const PAGES = [
  ['/v2/introduction', 'About Manila Central Church'],
  ['/v2/introduction/beliefs', 'What We Believe'],
  ['/v2/introduction/ci', 'Church Identity'],
  ['/v2/world-mission', 'World Mission'],
  ['/v2/world-mission/status', 'Mission Directory'],
  ['/v2/sermon', 'Sermons'],
  ['/v2/watch', 'Watch'],
  ['/v2/sermon/latest', 'Latest Sermon'],
  ['/v2/sermon/sunday', 'Sunday Sermons'],
  ['/v2/sermon/christian-life', 'Christian Life Seminar'],
  ['/v2/bible-seminar', 'Bible Seminar'],
  ['/v2/bible-seminar/adults', 'Bible Seminar for Adults'],
];

describe('V2 public routes', () => {
  test.each(PAGES)('%s renders its page', async (path, title) => {
    render(
      <MemoryRouter initialEntries={[path]}>
        <AppRoutes />
      </MemoryRouter>
    );

    const headings = await screen.findAllByRole('heading', { level: 1 }, { timeout: 10000 });
    expect(headings).toHaveLength(1);
    expect(headings[0]).toHaveTextContent(title);
  });
});
