import { fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { expect, test, vi } from 'vitest';
import { useAuth } from '../../context/AuthContext';
import { useDashboardStats } from '../../hooks/useDashboardStats';
import DashboardPage from './DashboardPage';

vi.mock('../../context/AuthContext', () => ({ useAuth: vi.fn() }));
vi.mock('../../hooks/useDashboardStats', () => ({ useDashboardStats: vi.fn() }));

test.each([
  { roleName: 'Group Leader', leadsGroupName: 'Young Adults' },
  {
    roleName: 'Leader',
    activeLeaderScopeKey: 'group:7',
    leaderAssignments: [{ scopeType: 'group', scopeKey: 'group:7', teamName: 'Young Adults' }],
  },
])('$roleName dashboard identifies the group and opens its roster', (user) => {
  useAuth.mockReturnValue({ user, hasPermission: (module, action) => module === 'members' && action === 'read' });
  useDashboardStats.mockReturnValue({
    data: {
      events: { upcoming: [] },
      roleSummary: { scopeName: 'Young Adults', membersInScope: 4, eligibleCandidates: 2 },
    },
  });

  render(
    <MemoryRouter initialEntries={['/dashboard']}>
      <Routes>
        <Route path="/dashboard" element={<DashboardPage />} />
        <Route path="/members" element={<h1>Assigned member roster</h1>} />
      </Routes>
    </MemoryRouter>,
  );

  expect(screen.getByRole('heading', { name: 'Group workspace' })).toBeVisible();
  expect(screen.getByRole('heading', { name: 'Group Care' })).toBeVisible();
  const membersCard = within(screen.getByRole('button', { name: /^Group Members/i }));
  expect(membersCard.getByText('4')).toBeVisible();
  expect(membersCard.getByText('Young Adults')).toBeVisible();
  const shortcuts = screen.getByRole('navigation', { name: 'Quick actions' });
  fireEvent.click(within(shortcuts).getByRole('button', { name: 'Group Roster' }));
  expect(screen.getByRole('heading', { name: 'Assigned member roster' })).toBeVisible();
});
