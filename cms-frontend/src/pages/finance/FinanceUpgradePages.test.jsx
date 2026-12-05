import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, test, vi } from 'vitest';
import axiosInstance from '../../api/axiosInstance';
import { downloadReportCsv } from '../../utils/reportCsv';
import FinanceFundsAccountsPage from './FinanceFundsAccountsPage';
import FinanceApprovalsPage from './FinanceApprovalsPage';
import FinanceReportsLedgerPage from './FinanceReportsLedgerPage';

vi.mock('../../api/axiosInstance', () => ({
  default: {
    get: vi.fn((url) => {
      if (url === '/finance/funds/balances') return Promise.resolve({ data: { data: [{ id: 1, name: 'General Fund', fund_code: 'GEN', is_restricted: 0, current_balance: 85000 }] } });
      if (url === '/finance/accounts/balances') return Promise.resolve({ data: { data: [{ id: 1, name: 'BPI Main Bank', account_type: 'bank', current_balance: 85000 }] } });
      if (url === '/finance/transfers') return Promise.resolve({ data: { data: [] } });
      if (url === '/finance/expenses/workflow') return Promise.resolve({ data: { data: [{ id: 10, transaction_number: 'EXP-202610-1001', date: '2026-10-12', payee: 'Meralco', description: 'Electricity', amount: 12400, status: 'pending_approval', category: { category_name: 'Utilities' } }] } });
      if (url === '/finance/expense-categories') return Promise.resolve({ data: { data: [{ id: 1, category_name: 'Utilities' }] } });
      if (url === '/finance/payment-methods') return Promise.resolve({ data: { data: [{ id: 1, method_name: 'Bank Transfer' }] } });
      if (url === '/finance/reports/statement') return Promise.resolve({ data: { data: { from: '2026-10-01', to: '2026-10-31', beginning_balance: 50000, total_income: 40000, total_expenses: 15000, ending_balance: 75000, internal_transfers_excluded: 5000 } } });
      if (url === '/finance/reports/expenses') return Promise.resolve({ data: { data: { report_type: 'monthly_category', grand_total: 15000, rows: [{ category: 'Utilities', count: 2, total: 15000 }] } } });
      if (url === '/finance/ledger') return Promise.resolve({ data: { data: [{ entry_type: 'income', id: 1, transaction_number: 'INC-202610-001', date: '2026-10-05', category: 'Tithes', description: 'Sunday Offering', amount: 40000, status: 'posted' }] } });
      return Promise.resolve({ data: { data: [] } });
    }),
  },
}));
vi.mock('../../context/AuthContext', () => ({ useAuth: () => ({ user: { roleName: 'Finance Team' }, hasPermission: () => true }) }));
vi.mock('../../hooks/useIsMobile', () => ({ default: () => false }));
vi.mock('../../utils/reportCsv', () => ({ downloadReportCsv: vi.fn() }));

const defaultGet = axiosInstance.get.getMockImplementation();
const dataResponse = (data) => ({ data: { data } });

function renderReports() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(<QueryClientProvider client={client}>
    <MemoryRouter initialEntries={['/finance/reports']}><FinanceReportsLedgerPage /></MemoryRouter>
  </QueryClientProvider>);
}

beforeEach(() => {
  axiosInstance.get.mockReset().mockImplementation(defaultGet);
  downloadReportCsv.mockClear();
});

describe('Phase 3 Finance Upgrade Pages', () => {
  test('FinanceFundsAccountsPage renders funds and accounts balances', async () => {
    render(<MemoryRouter initialEntries={['/finance/funds']}><FinanceFundsAccountsPage /></MemoryRouter>);
    await waitFor(() => expect(screen.getAllByText('General Fund').length).toBeGreaterThan(0));
    expect(screen.getAllByText('BPI Main Bank').length).toBeGreaterThan(0);
  });

  test('FinanceApprovalsPage renders pending expense approval queue with actions', async () => {
    render(<MemoryRouter initialEntries={['/finance/approvals']}><FinanceApprovalsPage /></MemoryRouter>);
    await waitFor(() => expect(screen.getByText('Meralco')).toBeInTheDocument());
    expect(screen.getByRole('button', { name: 'Approve' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Reject' })).toBeInTheDocument();
  });

  test('FinanceReportsLedgerPage renders consolidated statement and 5 report buttons', async () => {
    renderReports();
    await waitFor(() => expect(screen.getByText(/Consolidated Financial Statement/)).toBeInTheDocument());
    expect(screen.getByRole('button', { name: 'Expenses by Ministry' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Expenses by Event' })).toBeInTheDocument();
  });

  test('keeps expense rows and downloads tied to the selected report when requests overlap', async () => {
    let finishMinistry;
    const ministryResponse = new Promise((resolve) => { finishMinistry = resolve; });
    axiosInstance.get.mockImplementation(async (url, config) => {
      if (url === '/finance/ledger' && config?.params?.page) return dataResponse({ items: [] });
      if (url !== '/finance/reports/expenses') return defaultGet(url);
      switch (config.params.report_type) {
        case 'detail':
          return dataResponse({ grand_total: 1500, rows: [{ id: 44, amount: 1500, description: 'Speaker repair', category: { id: 3, category_name: 'Maintenance' } }] });
        case 'by_ministry':
          return ministryResponse;
        case 'by_event':
          return dataResponse({ grand_total: 750, rows: [{ event: 'Youth Fellowship', count: 1, total: 750 }] });
        default:
          return defaultGet(url);
      }
    });
    renderReports();

    userEvent.click(screen.getByRole('button', { name: 'Detailed Expense Transactions' }));
    expect(await screen.findByText('Speaker repair')).toBeInTheDocument();
    userEvent.click(screen.getByRole('button', { name: 'Expenses by Ministry' }));
    expect(screen.getByText('Loading report…')).toBeInTheDocument();
    expect(screen.queryByText('Speaker repair')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Download CSV' })).toBeDisabled();

    userEvent.click(screen.getByRole('button', { name: 'Expenses by Event' }));
    expect(await screen.findByText('Youth Fellowship')).toBeInTheDocument();
    await act(async () => finishMinistry(dataResponse({ grand_total: 1500, rows: [{ ministry: 'Choir Team', count: 1, total: 1500 }] })));
    expect(screen.getByText('Youth Fellowship')).toBeInTheDocument();
    expect(screen.queryByText('Choir Team')).not.toBeInTheDocument();

    userEvent.click(screen.getByRole('button', { name: 'Expenses by Ministry' }));
    expect(await screen.findByText('Choir Team')).toBeInTheDocument();
    const download = screen.getByRole('button', { name: 'Download CSV' });
    await waitFor(() => expect(download).toBeEnabled());
    userEvent.click(download);
    await waitFor(() => expect(downloadReportCsv).toHaveBeenCalledWith(
      expect.any(String), expect.any(String), expect.any(Array), expect.arrayContaining([{
        title: 'Expenses by Ministry', columns: ['Ministry', 'Transactions', 'Amount (PHP)'],
        records: [['Choir Team', 1, 1500], ['Total', '', 1500]],
      }]), 'csv',
    ));
  });

  test('keeps the statement and ledger available when the expense report fails', async () => {
    axiosInstance.get.mockImplementation(async (url) => {
      if (url === '/finance/reports/expenses') throw new Error('Expense endpoint unavailable');
      return defaultGet(url);
    });
    renderReports();

    expect(await screen.findByRole('alert')).toHaveTextContent('The expense report could not be loaded.');
    expect(screen.getByText(/Consolidated Financial Statement/)).toBeInTheDocument();
    expect(screen.getByText('Sunday Offering')).toBeInTheDocument();
    expect(screen.queryByText('No paid expenses recorded in this period.')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Download CSV' })).toBeDisabled();
  });
});
