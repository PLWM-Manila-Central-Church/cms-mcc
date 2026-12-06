import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, expect, test, vi } from 'vitest';
import BibleReadingPage from './BibleReadingPage';

const state = vi.hoisted(() => ({ get: vi.fn(), post: vi.fn(), delete: vi.fn(), download: vi.fn() }));
vi.mock('../../api/axiosInstance', () => ({ default: { get: state.get, post: state.post, delete: state.delete } }));
vi.mock('../../utils/reportCsv', () => ({ downloadReportCsv: state.download }));

beforeEach(() => {
  state.get.mockReset(); state.post.mockReset(); state.delete.mockReset(); state.download.mockReset();
  state.get.mockImplementation(async (path) => {
    if (path === '/bible-reading/summary') return { data: { data: {
      month: '2026-03', target: 31, total: 2, finished: 1,
      members: [
        { member_id: 1, name: 'Ana Cruz', completed: 31, target: 31, percent: 100, finished: true },
        { member_id: 2, name: 'Ben Reyes', completed: 4, target: 31, percent: 13, finished: false },
      ],
    } } };
    if (path === '/bible-reading/verses') return { data: { data: [
      { id: 7, group: 'Choir', group_id: 2, sunday_date: '2026-03-08', reference: 'John 3:16', verse_text: 'For God so loved the world.' },
    ] } };
    if (path === '/members/dropdowns/groups') return { data: { data: [{ id: 2, name: 'Choir' }] } };
    return { data: { data: [] } };
  });
  state.post.mockResolvedValue({ data: { data: { id: 8 } } });
  state.delete.mockResolvedValue({ data: { success: true } });
});

test('shows who finished the month and the assigned verses', async () => {
  render(<BibleReadingPage />);
  expect(await screen.findByText('Ana Cruz')).toBeInTheDocument();
  expect(screen.getByText('Ben Reyes')).toBeInTheDocument();
  expect(screen.getByText('31 / 31')).toBeInTheDocument();
  expect(screen.getByText('4 / 31')).toBeInTheDocument();
  expect(screen.getByText('Finished')).toBeInTheDocument();
  expect(screen.getByText(/John 3:16/)).toBeInTheDocument();
  expect(screen.getByText(/1 of 2 members finished/)).toBeInTheDocument();
});

test('waits for the selected month’s progress and verses before enabling exports', async () => {
  const initialMonth = new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Manila' }).slice(0, 7);
  const get = state.get.getMockImplementation();
  let finishProgress;
  let finishVerses;
  const pendingProgress = new Promise((resolve) => { finishProgress = resolve; });
  const pendingVerses = new Promise((resolve) => { finishVerses = resolve; });
  state.get.mockImplementation((path, config) => {
    if (config?.params?.month && config.params.month !== initialMonth) {
      if (path === '/bible-reading/summary') return pendingProgress;
      if (path === '/bible-reading/verses') return pendingVerses;
    }
    return get(path, config);
  });

  render(<BibleReadingPage />);
  expect(await screen.findByText('31 / 31')).toBeInTheDocument();
  expect(await screen.findByText(/John 3:16/)).toBeInTheDocument();
  const csv = screen.getByRole('button', { name: 'Download CSV' });
  const excel = screen.getByRole('button', { name: 'Download Excel' });
  expect(csv).toBeEnabled();
  expect(excel).toBeEnabled();

  userEvent.click(screen.getByRole('button', { name: 'Previous month' }));
  expect(screen.getByText('Loading member progress…')).toBeInTheDocument();
  expect(screen.getByText('Loading memory verses…')).toBeInTheDocument();
  expect(screen.queryByText('31 / 31')).not.toBeInTheDocument();
  expect(screen.queryByText(/John 3:16/)).not.toBeInTheDocument();
  expect(csv).toBeDisabled();
  expect(excel).toBeDisabled();

  await act(async () => finishProgress({ data: { data: {
    target: 30, total: 1, finished: 0,
    members: [{ member_id: 2, name: 'Ben Reyes', completed: 3, target: 30, percent: 10, finished: false }],
  } } }));
  expect(screen.getByText('3 / 30')).toBeInTheDocument();
  expect(csv).toBeDisabled();

  await act(async () => finishVerses({ data: { data: [] } }));
  expect(screen.getByText('No verse assigned for this month yet.')).toBeInTheDocument();
  expect(csv).toBeEnabled();
  expect(excel).toBeEnabled();
});

test('exports every matching member in the selected order with filtered totals', async () => {
  const month = new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Manila' }).slice(0, 7);
  const params = { month, search: 'Reyes', group_id: '2', cell_group_id: '4' };
  const members = Array.from({ length: 12 }, (_, index) => ({
    member_id: index + 1,
    name: `Reyes ${String(index + 1).padStart(2, '0')}`,
    completed: index < 11 ? index + 1 : 31,
    target: 31,
    percent: index < 11 ? 10 : 100,
    finished: index === 11,
  }));
  const get = state.get.getMockImplementation();
  state.get.mockImplementation((path, config) => {
    if (path === '/members/dropdowns/cell-groups') return Promise.resolve({ data: { data: [{ id: 4, name: 'Cell Four' }] } });
    if (path === '/bible-reading/summary' && config?.params?.search === 'Reyes' && config.params.group_id === '2' && config.params.cell_group_id === '4') {
      return Promise.resolve({ data: { data: { target: 31, total: 24, filtered_total: 12, finished: 4, members: [...members].reverse() } } });
    }
    return get(path, config);
  });

  render(<BibleReadingPage />);
  await screen.findByRole('option', { name: 'Cell Four' });
  fireEvent.change(screen.getByRole('searchbox', { name: 'Search name' }), { target: { value: ' Reyes ' } });
  fireEvent.change(screen.getByRole('combobox', { name: 'Filter by group' }), { target: { value: '2' } });
  fireEvent.change(screen.getByRole('combobox', { name: 'Filter by cell group' }), { target: { value: '4' } });
  fireEvent.change(screen.getByRole('combobox', { name: 'Order members' }), { target: { value: 'name' } });
  expect(await screen.findByText('Showing 10 of 12')).toBeInTheDocument();
  expect(screen.queryByText('Reyes 12')).not.toBeInTheDocument();

  for (const [label, format] of [['Download CSV', 'csv'], ['Download Excel', 'xlsx']]) {
    state.get.mockClear();
    state.download.mockClear();
    const button = screen.getByRole('button', { name: label });
    await waitFor(() => expect(button).toBeEnabled());
    fireEvent.click(button);
    await waitFor(() => expect(state.download).toHaveBeenCalledWith(
      `plwm-mcc-bible-reading-${month}.csv`,
      'Bible Reading',
      expect.arrayContaining([['Search name', 'Reyes'], ['Group', 'Choir'], ['Cell group', 'Cell Four'], ['Order', 'Name A–Z']]),
      expect.arrayContaining([
        expect.objectContaining({ title: 'Summary', records: [['Members', 12], ['Finished', 1], ['Target days', 31]] }),
        expect.objectContaining({ title: 'Member progress', records: members.map(({ name, completed, finished }) => [name, completed, finished ? 'Finished' : 'In progress']) }),
      ]),
      format,
    ));
    expect(state.get).toHaveBeenCalledWith('/bible-reading/summary', { params });
  }
});

test('keeps progress visible and allows retry when memory verses fail to load', async () => {
  const get = state.get.getMockImplementation();
  let failed = false;
  state.get.mockImplementation((path, config) => {
    if (path === '/bible-reading/verses' && !failed) {
      failed = true;
      return Promise.reject(new Error('Offline'));
    }
    return get(path, config);
  });

  render(<BibleReadingPage />);
  expect(await screen.findByRole('alert')).toHaveTextContent('Memory verses could not be loaded.');
  expect(await screen.findByText('31 / 31')).toBeInTheDocument();
  expect(screen.queryByText('No verse assigned for this month yet.')).not.toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Download CSV' })).toBeDisabled();

  userEvent.click(await screen.findByRole('button', { name: 'Refresh', exact: true }));
  expect(await screen.findByText(/John 3:16/)).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Download CSV' })).toBeEnabled();
});

test('assigns a verse and removes one', async () => {
  render(<BibleReadingPage />);
  await screen.findByText('Ana Cruz');

  fireEvent.change(screen.getByRole('combobox', { name: 'Group', exact: true }), { target: { value: '2' } });
  fireEvent.change(screen.getByLabelText('Sunday'), { target: { value: '2026-03-15' } });
  fireEvent.change(screen.getByLabelText('Reference'), { target: { value: 'Psalm 23' } });
  fireEvent.change(screen.getByLabelText('Verse text'), { target: { value: 'The LORD is my shepherd.' } });
  fireEvent.click(screen.getByRole('button', { name: 'Assign verse' }));

  await waitFor(() => expect(state.post).toHaveBeenCalledWith('/bible-reading/verses', expect.objectContaining({
    group_id: '2', sunday_date: '2026-03-15', reference: 'Psalm 23',
  })));

  fireEvent.click(screen.getByRole('button', { name: 'Remove' }));
  await waitFor(() => expect(state.delete).toHaveBeenCalledWith('/bible-reading/verses/7'));
});
