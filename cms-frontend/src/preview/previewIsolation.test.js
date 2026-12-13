import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import axios from 'axios';
import axiosInstance from '../api/axiosInstance';
import { enablePreviewApi } from './mockApi';
import fallback from '../../api/preview-unhandled.js';

describe('synthetic preview isolation', () => {
  const originalWindowFetch = window.fetch;
  const originalDefaultAdapter = axios.defaults.adapter;
  const originalInstanceAdapter = axiosInstance.defaults.adapter;
  const originalBaseURL = axiosInstance.defaults.baseURL;

  beforeAll(() => {
    window.fetch = vi.fn();
    axiosInstance.defaults.baseURL = '/api';
    enablePreviewApi();
  });

  afterAll(() => {
    window.fetch = originalWindowFetch;
    axios.defaults.adapter = originalDefaultAdapter;
    axiosInstance.defaults.adapter = originalInstanceAdapter;
    axiosInstance.defaults.baseURL = originalBaseURL;
    delete window.__MCC_PREVIEW_API_ENABLED__;
    delete window.__MCC_PREVIEW_NATIVE_FETCH__;
    window.localStorage.clear();
  });

  it('returns synthetic sessions and public content through the shared API client', async () => {
    const session = await axiosInstance.get('/auth/session');
    expect(session.data.data.user.email).toContain('@example.test');
    const response = await window.fetch('/api/public/stats');
    const stats = await response.json();
    expect(stats.data.upcomingEvents[0].title).toBe('Sunday Worship Service');
  });

  it('returns the complete synthetic dashboard shape used by role workspaces', async () => {
    const response = await axiosInstance.get('/dashboard/stats');
    const stats = response.data.data;

    expect(stats.synthetic).toBe(true);
    expect(stats.finance).toMatchObject({
      availableBalance: 10700,
      totalThisMonth: 12500,
      totalExpenseThisMonth: 1800,
      netThisMonth: 10700,
    });
    expect(stats.members).toMatchObject({ total: 3, active: 2 });
    expect(stats.events.upcoming[0]).toMatchObject({ title: 'Sunday Worship Service', start_date: '2026-12-20' });
    expect(stats.services).toMatchObject({ upcoming: 1 });
    expect(stats.inventory).toEqual({ pendingRequests: 1, lowStock: 1 });
    expect(stats.upcomingSchedules).toHaveLength(3);
    expect(stats.attendanceOverview[0].total).toBe(2);
    expect(stats.roleSummary.recordsThisMonth).toBe(2);
  });

  it('returns event assignments in the shape expected by the finance workspace', async () => {
    const response = await axiosInstance.get('/events/my-assignments');

    expect(response.data.data).toEqual([{
      event: expect.objectContaining({ id: 201, title: 'Sunday Worship Service', start_date: '2026-12-20' }),
      duties: ['Welcome team'],
    }]);
  });

  it('persists record changes only in browser local storage', async () => {
    await axiosInstance.post('/members', { first_name: 'Local', last_name: 'Demo', status: 'Active' });
    const response = await axiosInstance.get('/members');
    expect(response.data.data.some((member) => member.first_name === 'Local')).toBe(true);
  });

  it('rejects absolute requests to the production API', async () => {
    await expect(axiosInstance.get('https://plwm-mcc-api.onrender.com/api/auth/session')).rejects.toThrow(/same-origin/i);
    await expect(window.fetch('https://plwm-mcc-api.onrender.com/api/public/stats')).rejects.toThrow(/same-origin/i);
  });

  it('returns a non-cacheable 404 for any unmocked preview API request', () => {
    const response = {
      headers: {},
      setHeader(name, value) { this.headers[name] = value; },
      status(code) { this.statusCode = code; return this; },
      end(body) { this.body = JSON.parse(body); },
    };
    fallback({}, response);
    expect(response.statusCode).toBe(404);
    expect(response.headers['Cache-Control']).toBe('no-store');
    expect(response.body.code).toBe('PREVIEW_API_ROUTE_UNAVAILABLE');
  });
});
