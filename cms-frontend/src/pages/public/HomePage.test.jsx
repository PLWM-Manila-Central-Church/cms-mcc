import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { configure, getConfig } from '@testing-library/dom';
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterAll, afterEach, beforeAll, beforeEach, expect, test, vi } from 'vitest';
import HomePage from './HomePage';
import { WebsiteContentProvider, websiteContentQuery } from './websiteContent';

const originalAsyncTimeout = getConfig().asyncUtilTimeout;
beforeAll(() => configure({ asyncUtilTimeout: 5000 }));
afterAll(() => configure({ asyncUtilTimeout: originalAsyncTimeout }));

vi.mock('../../utils/langUtils', () => ({
  LANGS: [{ code: 'en', label: 'English' }],
  getLangCode: () => 'en',
  saveLangCode: vi.fn(),
  applyGTLang: vi.fn(),
  loadGTScript: vi.fn(),
}));

beforeEach(() => {
  vi.stubGlobal('matchMedia', vi.fn(() => ({ matches: false, addEventListener() {}, removeEventListener() {} })));
  vi.spyOn(window, 'scrollTo').mockImplementation(() => {});
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

const publicResponse = (data) => ({ ok: true, json: async () => ({ data }) });

function renderHome({ content = {}, stats = vi.fn().mockResolvedValue(publicResponse({ upcomingEvents: [] })) } = {}) {
  vi.stubGlobal('fetch', vi.fn((url) => String(url).endsWith('/public/content')
    ? Promise.resolve(publicResponse(content))
    : stats()));
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter>
        <Routes>
          <Route element={<WebsiteContentProvider />}><Route index element={<HomePage />} /></Route>
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  );
  return queryClient;
}

test('the homepage counts the published church directory, including an empty branch list', async () => {
  renderHome({ content: {
    'branch-directory.churches': [{ name: 'Church A' }, { name: 'Church B' }],
    'branch-directory.mission-branches': [],
  } });

  const churches = within(screen.getByText('PLWM Churches', { exact: true }).parentElement);
  const branches = within(screen.getByText('Mission Branches', { exact: true }).parentElement);
  await waitFor(() => expect(churches.getByText('2', { exact: true })).toBeInTheDocument());
  expect(branches.getByText('0', { exact: true })).toBeInTheDocument();
});

test('the hero and agenda use the same current event, and the agenda expands in Manila schedule order', async () => {
  const events = [
    { id: 5, title: 'Evening service', timing: 'upcoming', start_date: '2026-12-08', start_time: '19:00:00' },
    { id: 4, title: 'Morning service', timing: 'upcoming', start_date: '2026-12-08', start_time: '09:00:00' },
    { id: 3, title: 'Fellowship today', timing: 'current', start_date: '2026-12-07' },
    { id: 2, title: 'Midday service', timing: 'current', start_date: '2026-12-07', start_time: '12:00:00', end_time: '13:00:00' },
    { id: 1, title: 'Bible Seminar', timing: 'current', start_date: '2026-12-05', end_date: '2026-12-09', description: 'Meet in the Main Hall.' },
    { id: 6, title: 'Previous service', timing: 'past', start_date: '2026-12-01' },
  ];
  renderHome({ stats: vi.fn().mockResolvedValue(publicResponse({ upcomingEvents: events, cellGroups: 24 })) });
  const agenda = within(screen.getByRole('region', { name: 'Events / Announcements' }));
  const listTitles = () => agenda.getAllByRole('heading', { level: 3 }).map((heading) => heading.textContent);
  const teaser = await screen.findByRole('link', { name: /Ongoing.*Bible Seminar/ });
  expect(teaser).toHaveAttribute('href', '/#events');
  expect(within(teaser).getByText('Ongoing')).toBeVisible();
  expect(within(teaser).getByText('Dec 5–9')).toBeVisible();
  expect(listTitles()).toEqual(['Bible Seminar', 'Fellowship today', 'Midday service']);
  expect(agenda.getByText('Today')).toBeVisible();
  expect(agenda.getByText('Happening now')).toBeVisible();
  expect(screen.getByText('Cell Groups', { exact: true }).parentElement).toHaveTextContent('24');

  fireEvent.click(agenda.getByRole('button', { name: /Show all events/ }));
  expect(listTitles()).toEqual(['Bible Seminar', 'Fellowship today', 'Midday service', 'Morning service', 'Evening service']);
  const disclosure = agenda.getByLabelText('Event details for Midday service');
  fireEvent.click(disclosure);
  expect(within(disclosure.parentElement).getByText('12:00 PM – 1:00 PM Manila time')).toBeVisible();
  fireEvent.click(agenda.getByRole('button', { name: 'Show fewer events' }));
  expect(listTitles()).toHaveLength(3);
});

test('a published gathering update changes both the visit section and public footer', async () => {
  const gathering = { title: 'Sunday Service', lang: 'Filipino Service', time: 'Sunday 9:30 AM', loc: 'Main Hall' };
  const queryClient = renderHome({ content: { 'home.gatherings': [gathering] } });
  const visit = within(screen.getByRole('region', { name: 'Plan your visit' }));
  const footer = within(screen.getByRole('contentinfo'));
  expect(await visit.findByText('Sunday 9:30 AM')).toBeVisible();
  expect(footer.getByText(/Sunday 9:30 AM — Filipino Service/)).toBeVisible();
  expect(visit.getByRole('link', { name: /Get directions/ })).toHaveAttribute('href', expect.stringContaining('Manila%20Central%20Church'));

  act(() => {
    queryClient.setQueryData(websiteContentQuery, {
      'home.gatherings': [{ ...gathering, time: 'Sunday 10:00 AM', loc: 'Medium Hall' }],
    });
  });
  expect(await visit.findByText('Sunday 10:00 AM')).toBeVisible();
  expect(footer.getByText(/Sunday 10:00 AM.*Medium Hall/)).toBeVisible();
  expect(footer.queryByText(/Sunday 9:30 AM/)).toBeNull();
});

test('an unavailable calendar leaves the visit schedule available and recovers on retry', async () => {
  const stats = vi.fn()
    .mockResolvedValueOnce({ ok: false })
    .mockResolvedValueOnce(publicResponse({ upcomingEvents: [] }));
  renderHome({ stats });
  expect(await screen.findByText('The church calendar is temporarily unavailable.')).toBeVisible();
  const weeklyLink = screen.getByRole('link', { name: /Filipino Sunday Sermon Service/ });
  expect(weeklyLink).toHaveAttribute('href', '/#visit');
  expect(within(weeklyLink).getByText('Weekly gatherings')).toBeVisible();
  expect(screen.queryByText('Cell Groups', { exact: true })).toBeNull();

  fireEvent.click(screen.getByRole('button', { name: 'Try again' }));
  expect(await screen.findByText(/No events are listed right now/)).toBeVisible();
  expect(stats).toHaveBeenCalledTimes(2);
});

test('a failed refresh keeps the last agenda without a stale happening-now label', async () => {
  const event = {
    id: 1, title: 'Sunday service', timing: 'current', start_date: '2026-12-06',
    start_time: '09:00:00', end_time: '10:00:00',
  };
  const stats = vi.fn().mockResolvedValueOnce(publicResponse({ upcomingEvents: [event] })).mockResolvedValueOnce({ ok: false });
  const queryClient = renderHome({ stats });
  const agenda = within(screen.getByRole('region', { name: 'Events / Announcements' }));
  expect(await agenda.findByText('Happening now')).toBeVisible();

  await act(async () => { await queryClient.refetchQueries({ queryKey: ['public-home-stats'] }); });
  expect(await agenda.findByText(/Showing the last available schedule/)).toBeVisible();
  expect(agenda.getByRole('heading', { name: 'Sunday service' })).toBeVisible();
  expect(agenda.queryByText('Happening now')).toBeNull();
});
