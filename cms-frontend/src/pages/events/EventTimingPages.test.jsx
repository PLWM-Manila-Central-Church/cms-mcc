import { render, screen, within } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, test, vi } from 'vitest';
import axiosInstance from '../../api/axiosInstance';
import EventDetailPage from './EventDetailPage';
import EventsPage from './EventsPage';

const auth = vi.hoisted(() => ({
  user: { roleName: 'Cell Group Leader', memberId: 12 },
  hasPermission: vi.fn(),
}));

vi.mock('../../api/axiosInstance', () => ({ default: { get: vi.fn() } }));
vi.mock('../../context/AuthContext', () => ({ useAuth: () => auth }));
vi.mock('../../context/ConfirmationContext', () => ({ useConfirmation: () => ({ confirm: vi.fn() }) }));
vi.mock('../../components/events/EventWorkspacePanel', () => ({ default: () => <section aria-label="Event workspace" /> }));

const seminar = {
  id: 11,
  title: 'Bible Seminar',
  status: 'Ongoing',
  lifecycle_status: 'ongoing',
  timing: 'past',
  start_date: '2026-10-19',
  end_date: '2026-10-23',
  EventRegistrations: [],
};

const response = (data) => ({ data: { data } });

function openDetail(overrides = {}) {
  axiosInstance.get.mockResolvedValue(response({ ...seminar, ...overrides }));
  render(
    <MemoryRouter initialEntries={['/events/11']}>
      <Routes><Route path="/events/:id" element={<EventDetailPage />} /></Routes>
    </MemoryRouter>,
  );
}

describe('event timing in the staff pages', () => {
  beforeEach(() => {
    vi.resetAllMocks();
    auth.hasPermission.mockImplementation((module, action) =>
      ['events', 'qr_attendance'].includes(module) && action === 'read');
  });

  test('labels an ended event as past and shows registration as closed', async () => {
    openDetail();

    expect(await screen.findByText('Past event')).toBeVisible();
    expect(screen.getByText('Registration is closed.')).toBeVisible();
    expect(screen.queryByText(/contact the office/i)).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /register for this event/i })).not.toBeInTheDocument();
    expect(screen.getByRole('region', { name: 'Event workspace' })).toBeVisible();
    expect(screen.getByRole('button', { name: 'Open QR Attendance' })).toBeVisible();
  });

  test('shows an existing registration after the event ends and closes self-cancellation', async () => {
    auth.hasPermission.mockReturnValue(true);
    openDetail({ EventRegistrations: [{ member_id: 12 }] });

    expect(await screen.findByText('You are registered for this event')).toBeVisible();
    expect(screen.queryByRole('button', { name: 'Cancel Registration', exact: true })).not.toBeInTheDocument();
  });

  test('shows the registration button for an open event when the role permits it', async () => {
    auth.hasPermission.mockImplementation((module, action) =>
      (module === 'events' && action === 'read') || (module === 'event_registrations' && action === 'create'));
    openDetail({ timing: 'current' });

    expect(await screen.findByText('Happening now')).toBeVisible();
    expect(screen.getByRole('button', { name: /register for this event/i })).toBeEnabled();
  });

  test('shows the closed registration deadline during an event', async () => {
    openDetail({ timing: 'current', registration_deadline: '2000-01-01T12:00:00Z' });

    expect(await screen.findByText('Happening now')).toBeVisible();
    expect(screen.getByText('Registration is closed.')).toBeVisible();
    expect(screen.getByText(/8:00 PM.*\(Closed\)/i)).toBeVisible();
  });

  test('labels a draft without exposing registration', async () => {
    openDetail({ lifecycle_status: 'draft', status: 'Upcoming', timing: null });

    expect(await screen.findByText('Private draft')).toBeVisible();
    expect(screen.queryByText(/registration is closed|contact the office/i)).not.toBeInTheDocument();
  });

  test('uses the same labels on the list for events sharing a stored status', async () => {
    const current = { ...seminar, id: 22, title: 'Sunday Fellowship', timing: 'current' };
    axiosInstance.get.mockImplementation(async (path) =>
      path === '/events/categories' ? response([]) : response({ events: [seminar, current], total: 2 }));
    render(<MemoryRouter><EventsPage /></MemoryRouter>);

    const pastRow = await screen.findByRole('row', { name: /Bible Seminar/ });
    const currentRow = screen.getByRole('row', { name: /Sunday Fellowship/ });
    expect(within(pastRow).getByText('Past event')).toBeVisible();
    expect(within(currentRow).getByText('Happening now')).toBeVisible();
  });
});
