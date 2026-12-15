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
    expect(stats.data.upcomingEvents[0]).toMatchObject({
      title: 'Sunday Worship Service', start_date: '2026-12-20', timing: 'upcoming',
    });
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

  it('matches the list and dropdown contracts used by member and event workspaces', async () => {
    const members = await axiosInstance.get('/members?page=1&limit=20');
    expect(members.data.data).toMatchObject({
      total: 3,
      total_pages: 1,
    });
    expect(members.data.data.members[0]).toMatchObject({ id: 101, first_name: 'Maya' });

    const groups = await axiosInstance.get('/members/dropdowns/groups');
    const cellGroups = await axiosInstance.get('/members/dropdowns/cell-groups');
    expect(groups.data.data[0]).toMatchObject({ id: 702, name: 'Young Adults Fellowship' });
    expect(cellGroups.data.data[0]).toMatchObject({ id: 701, name: 'Sample Cell Group' });

    const events = await axiosInstance.get('/events?page=1&limit=20');
    expect(events.data.data).toMatchObject({
      total: 2,
      total_pages: 1,
      status_counts: { All: 2, Upcoming: 2 },
    });
    expect(events.data.data.events[0]).toMatchObject({ id: 201, title: 'Sunday Worship Service', status: 'Upcoming' });

    const categories = await axiosInstance.get('/events/categories');
    expect(categories.data.data).toEqual([
      { id: 801, name: 'Worship' },
      { id: 802, name: 'Bible Study' },
    ]);
  });

  it('returns distinct serving-team roles for member assignment', async () => {
    const servingRoles = await axiosInstance.get('/ministry/roles');

    expect(servingRoles.data.data.map((role) => role.name)).toEqual([
      'Worship Ministry',
      'Community Care',
    ]);
  });

  it('returns finance categories, summary rows, and paginated records in the UI contract', async () => {
    const categories = await axiosInstance.get('/finance/categories');
    const summary = await axiosInstance.get('/finance/summary');
    const records = await axiosInstance.get('/finance', { params: { page: 1, limit: 15 } });
    const members = await axiosInstance.get('/finance/members/search', { params: { q: 'Maya', limit: 6 } });

    expect(categories.data.data.map((category) => category.name)).toEqual(['Offering', 'Tithes', 'Missions']);
    expect(summary.data.data).toEqual([{
      category_id: 901,
      category: { id: 901, name: 'Offering' },
      total_amount: 12500,
      count: 1,
    }]);
    expect(records.data.data).toMatchObject({
      total: 1,
      total_pages: 1,
      records: [{
        id: 501,
        category: { id: 901, name: 'Offering' },
        Member: { id: 101, first_name: 'Maya', last_name: 'Sample' },
      }],
    });
    expect(members.data.data).toMatchObject([{ id: 101, first_name: 'Maya', last_name: 'Sample' }]);
  });

  it('keeps life-stage groups separate from serving ministries', async () => {
    const lifeStageGroups = await axiosInstance.get('/ministries');
    const servingMinistries = await axiosInstance.get('/groups');
    const memberGroupOptions = await axiosInstance.get('/members/dropdowns/groups');

    expect(lifeStageGroups.data.data.map((group) => group.name)).toEqual([
      'Young Adults Fellowship',
      "Men's Fellowship",
      "Women's Fellowship",
    ]);
    expect(servingMinistries.data.data.map((group) => group.name)).toEqual([
      'Worship Ministry',
      'Community Care',
    ]);
    expect(memberGroupOptions.data.data).toEqual(lifeStageGroups.data.data);
  });

  it('persists record changes only in browser local storage', async () => {
    await axiosInstance.post('/members', { first_name: 'Local', last_name: 'Demo', status: 'Active' });
    const response = await axiosInstance.get('/members');
    expect(response.data.data.members.some((member) => member.first_name === 'Local')).toBe(true);
  });

  it('provides working synthetic member portal and ministry flows', async () => {
    const schedule = await axiosInstance.get('/member-portal/schedule');
    expect(schedule.data.data.assignments[0].Service.title).toBe('Sunday Worship Service');
    expect(schedule.data.data.schedules).toEqual(expect.arrayContaining([
      expect.objectContaining({ kind: 'practice' }),
      expect.objectContaining({ kind: 'cleaning' }),
    ]));

    const engagement = await axiosInstance.get('/member-portal/engagement');
    expect(engagement.data.data.activities[0].title).toBe('Year-end Fellowship');
    await axiosInstance.post('/member-portal/activities/9707/rsvp', { response: 'yes', decline_reason: null });
    await axiosInstance.post('/member-portal/messages', { body: 'Preview message' });
    await axiosInstance.post('/member-portal/feedback', { category: 'prayer_request', message: 'Synthetic request' });
    const refreshedEngagement = await axiosInstance.get('/member-portal/engagement');
    expect(refreshedEngagement.data.data.activities[0].my_response).toBe('yes');
    expect(refreshedEngagement.data.data.messages.at(-1).body).toBe('Preview message');
    expect(refreshedEngagement.data.data.feedback.at(-1).message).toBe('Synthetic request');

    const requestList = await axiosInstance.get('/services/substitutes/mine');
    expect(requestList.data.data[0].assignment.Service.title).toBe('Sunday Worship Service');
    const eligibleServices = await axiosInstance.get('/services/substitutes/eligible-services');
    expect(eligibleServices.data.data).toEqual([expect.objectContaining({ id: 9502, title: 'Midweek Bible Study' })]);
    await axiosInstance.post('/services/substitutes', { service_id: 9502, reason: 'Synthetic local request' });
    expect((await axiosInstance.get('/services/substitutes/mine')).data.data).toHaveLength(2);

    const invites = await axiosInstance.get('/member-portal/ministry-invites');
    await axiosInstance.patch(`/events/invites/${invites.data.data[0].id}/respond`, { response_status: 'attending' });
    expect((await axiosInstance.get('/member-portal/ministry-invites')).data.data[0].response_status).toBe('attending');
  });

  it('supports synthetic Bible reading and labels its QR image as non-scannable', async () => {
    const bible = await axiosInstance.get('/member-portal/bible-reading', { params: { month: '2026-12' } });
    expect(bible.data.data.days).toHaveLength(31);
    expect(bible.data.data.days[0]).toMatchObject({ date: '2026-12-01', placeholder: false });

    expect((await axiosInstance.get('/member-portal/attendance-qr')).data.data.available).toBe(false);
    const issued = await axiosInstance.post('/member-portal/attendance-qr', {});
    expect(issued.data.data).toMatchObject({ available: true, synthetic: true });
    const image = await axiosInstance.get('/member-portal/attendance-qr/image.png', { responseType: 'blob' });
    expect(image.data.type).toBe('image/svg+xml');
    expect(await image.data.text()).toContain('Not a scannable attendance QR');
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
