import { describe, test, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import AppRoutes from '../../../routes/AppRoute';

vi.mock('../../../context/AuthContext', () => ({
  useAuth: () => ({ user: null, loading: false }),
}));

describe('/v2 route', () => {
  test('renders the V2 hero without touching the V1 home route', async () => {
    render(
      <MemoryRouter initialEntries={['/v2']}>
        <AppRoutes />
      </MemoryRouter>
    );

    expect(
      await screen.findByRole(
        'heading',
        { level: 1, name: /^manila central church$/i },
        { timeout: 5000 },
      )
    ).toBeInTheDocument();
  });
});
