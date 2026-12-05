import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, expect, test, vi } from 'vitest';
import HomePage from './HomePage';
import { WebsiteContentProvider } from './websiteContent';

vi.mock('./PublicLayout', () => ({ default: ({ children }) => <>{children}</> }));
afterEach(() => vi.unstubAllGlobals());

test('the homepage counts the published church directory, including an empty branch list', async () => {
  vi.stubGlobal('matchMedia', vi.fn(() => ({ matches: false, addEventListener() {}, removeEventListener() {} })));
  vi.stubGlobal('IntersectionObserver', class { observe() {} disconnect() {} });
  vi.stubGlobal('fetch', vi.fn(async (url) => ({
    ok: true,
    json: async () => ({ data: String(url).endsWith('/public/content') ? {
      'branch-directory.churches': [{ name: 'Church A' }, { name: 'Church B' }],
      'branch-directory.mission-branches': [],
    } : {} }),
  })));
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(<QueryClientProvider client={queryClient}><MemoryRouter><Routes>
    <Route element={<WebsiteContentProvider />}><Route index element={<HomePage />} /></Route>
  </Routes></MemoryRouter></QueryClientProvider>);

  const churches = within(screen.getByText('PLWM Churches', { exact: true }).parentElement);
  const branches = within(screen.getByText('Mission Branches', { exact: true }).parentElement);
  await waitFor(() => expect(churches.getByText('2', { exact: true })).toBeInTheDocument());
  expect(branches.getByText('0', { exact: true })).toBeInTheDocument();
});
