import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { expect, test, vi } from 'vitest';
import PastorAttendanceReport from './PastorAttendanceReport';

const api = vi.hoisted(() => ({ get: vi.fn() }));
vi.mock('../../api/axiosInstance', () => ({ default: api }));
vi.mock('../../utils/reportCsv', () => ({ downloadServerReportExcel: vi.fn() }));

const event = { type: 'event', id: 7, title: 'Youth Fellowship', date: '2026-12-05' };
const eventSession = {
  target_type: 'event', target_id: event.id, activity_title: event.title,
  activity_date: event.date, session_title: 'No QR attendance session', session_status: 'no_session',
};
const reportResponse = (sessions) => ({ data: { data: {
  filters: { time_zone: 'Asia/Manila' },
  summary: {}, review_health: {}, trends: [], event_activity_summary: [],
  team_breakdown: { cell_groups: [], groups: [] },
  activity_options: [event], sessions,
  pagination: { page: 1, total_pages: 1, total: sessions.length },
} } });

test('waits for edited filters to be applied and loaded before exporting attendance', async () => {
  let finishFilteredReport;
  const filteredReport = new Promise((resolve) => { finishFilteredReport = resolve; });
  api.get.mockImplementation(async (url, { params }) => {
    if (url.endsWith('/export.csv')) return { data: new Blob(['attendance']) };
    if (params.activity_id) return filteredReport;
    return reportResponse([eventSession]);
  });

  render(<MemoryRouter><PastorAttendanceReport /></MemoryRouter>);
  const excel = screen.getByRole('button', { name: 'Download Excel', exact: true });
  const csv = screen.getByRole('button', { name: 'Export filtered report', exact: true });
  await waitFor(() => expect(csv).toBeEnabled());

  userEvent.selectOptions(screen.getByRole('combobox', { name: 'Activity type', exact: true }), 'event');
  userEvent.selectOptions(screen.getByRole('combobox', { name: 'Activity', exact: true }), 'event:7');
  expect(screen.getByText('Apply filters before exporting.')).toBeInTheDocument();
  expect(excel).toBeDisabled();
  expect(csv).toBeDisabled();

  userEvent.click(screen.getByRole('button', { name: 'Apply filters', exact: true }));
  expect(screen.getByText('Loading the filtered attendance report…')).toBeInTheDocument();
  expect(excel).toBeDisabled();
  expect(csv).toBeDisabled();

  await act(async () => finishFilteredReport(reportResponse([eventSession])));
  expect(excel).toBeEnabled();
  expect(csv).toBeEnabled();
  userEvent.click(excel);
  await waitFor(() => expect(api.get).toHaveBeenCalledWith('/attendance/pastor-report/export.csv', {
    params: expect.objectContaining({ activity_type: 'event', activity_id: '7' }), responseType: 'blob',
  }));
});
