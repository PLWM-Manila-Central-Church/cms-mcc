import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { expect, test, vi } from 'vitest';
import { ConfirmationProvider } from '../../context/ConfirmationContext';
import InventoryPage from './InventoryPage';

const api = vi.hoisted(() => ({ get: vi.fn(), patch: vi.fn() }));
vi.mock('../../api/axiosInstance', () => ({ default: api }));
vi.mock('../../context/AuthContext', () => ({
  useAuth: () => ({ user: { id: 1, roleName: 'System Admin' }, hasPermission: () => true }),
}));
vi.mock('../../components/inventory/InventoryOperationsPanel', () => ({ default: () => null }));

const response = (data) => ({ data: { data } });
const requestsResponse = (requests) => response({ requests, total: requests.length, total_pages: 1 });
const emptyInventoryResponse = (url) => {
  if (url.startsWith('/inventory/items?')) return response({ items: [], total: 0, total_pages: 1 });
  if (url === '/inventory/request-contexts') return response({ events: [], services: [], ministries: [] });
  return response([]);
};

test('keeps Pending empty when the earlier All requests response arrives late', async () => {
  let finishAllRequests;
  const allRequests = new Promise((resolve) => { finishAllRequests = resolve; });
  api.get.mockImplementation(async (url) => {
    if (url.startsWith('/inventory/requests/all?')) {
      return url.includes('status=pending') ? requestsResponse([]) : allRequests;
    }
    return emptyInventoryResponse(url);
  });

  render(<MemoryRouter><ConfirmationProvider><InventoryPage /></ConfirmationProvider></MemoryRouter>);
  userEvent.click(screen.getByRole('button', { name: 'Requests', exact: true }));
  userEvent.click(screen.getByRole('button', { name: 'Pending', exact: true }));
  expect(await screen.findByText('No requests found.')).toBeInTheDocument();

  await act(async () => finishAllRequests(requestsResponse([
    { id: 1, status: 'approved', item: { name: 'Approved microphone' }, quantity: 1 },
  ])));

  expect(screen.getByText('No requests found.')).toBeInTheDocument();
  expect(screen.queryByText('Approved microphone')).not.toBeInTheDocument();
});

test('refreshes the current filter if the user switches filters during approval', async () => {
  const request = { id: 2, status: 'pending', item: { name: 'Projector' }, quantity: 1 };
  let finishApproval;
  let approved = false;
  api.patch.mockImplementation(() => new Promise((resolve) => { finishApproval = resolve; }));
  api.get.mockImplementation(async (url) => {
    if (!url.startsWith('/inventory/requests/all?')) return emptyInventoryResponse(url);
    if (url.includes('status=approved')) return requestsResponse(approved ? [{ ...request, status: 'approved' }] : []);
    return requestsResponse(approved ? [] : [request]);
  });

  render(<MemoryRouter><ConfirmationProvider><InventoryPage /></ConfirmationProvider></MemoryRouter>);
  userEvent.click(screen.getByRole('button', { name: 'Requests', exact: true }));
  userEvent.click(await screen.findByRole('button', { name: 'Approve and reserve', exact: true }));
  userEvent.click(screen.getByRole('button', { name: 'Approved', exact: true }));
  expect(await screen.findByText('No requests found.')).toBeInTheDocument();

  await act(async () => {
    approved = true;
    finishApproval(response({ ...request, status: 'approved' }));
  });

  expect(await screen.findByText('Projector')).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Approved', pressed: true })).toBeInTheDocument();
  expect(screen.queryByRole('button', { name: 'Approve and reserve' })).not.toBeInTheDocument();
});
