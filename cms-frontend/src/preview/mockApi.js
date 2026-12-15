import axios, { AxiosError } from 'axios';
import axiosInstance from '../api/axiosInstance';

const STORAGE_KEY = 'mcc-preview-data-v1';
const ROLE_KEY = 'mcc-preview-role-v1';

export const PREVIEW_ROLES = [
  'System Admin',
  'Pastor',
  'Registration Team',
  'Finance Team',
  'Cell Group Leader',
  'Group Leader',
  'Ministry Leader',
  'Leader',
  'Member',
];

const allPermissions = [
  'dashboard:read', 'members:read', 'members:create', 'members:update',
  'users:read', 'users:create', 'users:update', 'events:read', 'events:create',
  'events:update', 'attendance:read', 'attendance:create', 'finance:read',
  'finance:create', 'finance:update', 'inventory:read', 'inventory:create',
  'inventory:update', 'cell_groups:read', 'cell_groups:update',
  'ministries:read', 'ministries:update', 'reports:read', 'settings:read',
  'settings:update', 'archives:read', 'notifications:read',
];
export const PREVIEW_PERMISSIONS = allPermissions;

const initialFixtures = () => ({
  members: [
    { id: 101, first_name: 'Maya', last_name: 'Sample', email: 'maya.sample@example.test', status: 'Active', phone: '+639170000101', joined_date: '2024-02-18' },
    { id: 102, first_name: 'Noah', last_name: 'Demo', email: 'noah.demo@example.test', status: 'Active', phone: '+639170000102', joined_date: '2023-08-06' },
    { id: 103, first_name: 'Leah', last_name: 'Example', email: 'leah.example@example.test', status: 'Pending', phone: '+639170000103', joined_date: '2026-11-23' },
  ],
  users: [
    { id: 1, name: 'Preview Administrator', email: 'admin@example.test', roleName: 'System Admin', status: 'Active' },
    { id: 2, name: 'Preview Member', email: 'member@example.test', roleName: 'Member', status: 'Active' },
  ],
  events: [
    { id: 201, title: 'Sunday Worship Service', date: '2026-12-20', start_date: '2026-12-20', start_time: '10:00', location: 'Manila Central Church', category_id: 801, status: 'Upcoming', lifecycle_status: 'published', capacity: 120, registrations_count: 36 },
    { id: 202, title: 'Community Bible Study', date: '2026-12-22', start_date: '2026-12-22', start_time: '18:30', location: 'Main Fellowship Hall', category_id: 802, status: 'Upcoming', lifecycle_status: 'published', capacity: 40, registrations_count: 12 },
  ],
  eventCategories: [
    { id: 801, name: 'Worship' },
    { id: 802, name: 'Bible Study' },
  ],
  attendance: [
    { id: 301, member_id: 101, member_name: 'Maya Sample', service_name: 'Sunday Worship Service', date: '2026-12-13', status: 'present' },
    { id: 302, member_id: 102, member_name: 'Noah Demo', service_name: 'Sunday Worship Service', date: '2026-12-13', status: 'present' },
  ],
  inventory: [
    { id: 401, name: 'Wireless Microphone', category: 'Audio', quantity: 8, available_quantity: 5, status: 'available' },
    { id: 402, name: 'Folding Chair', category: 'Furniture', quantity: 80, available_quantity: 74, status: 'available' },
  ],
  financeCategories: [
    { id: 901, name: 'Offering', category_type: 'income', is_active: true },
    { id: 902, name: 'Tithes', category_type: 'income', is_active: true },
    { id: 903, name: 'Missions', category_type: 'income', is_active: true },
  ],
  finance: [
    {
      id: 501,
      member_id: 101,
      Member: { id: 101, first_name: 'Maya', last_name: 'Sample' },
      is_anonymous: false,
      category_id: 901,
      category: { id: 901, name: 'Offering' },
      transaction_date: '2026-12-13',
      description: 'Sunday offering (synthetic)',
      receipt_number: 'PREVIEW-501',
      payment_method: 'cash',
      type: 'income',
      amount: 12500,
      status: 'posted',
      attachments: [],
    },
    { id: 502, transaction_date: '2026-12-12', description: 'Fellowship supplies (synthetic)', type: 'expense', amount: 1800, status: 'approved' },
  ],
  ministries: [
    { id: 702, name: 'Young Adults Fellowship', leader_name: 'Preview Leader', member_count: 8, active_member_count: 7, inactive_member_count: 1, age_min: 18, age_max: 35, status: 'Active', description: 'A synthetic fellowship group for young adults.' },
    { id: 703, name: "Men's Fellowship", leader_name: 'Preview Leader', member_count: 6, active_member_count: 6, inactive_member_count: 0, status: 'Active', description: 'A synthetic fellowship group for men.' },
    { id: 704, name: "Women's Fellowship", leader_name: 'Preview Leader', member_count: 7, active_member_count: 6, inactive_member_count: 1, status: 'Active', description: 'A synthetic fellowship group for women.' },
  ],
  cellgroups: [{ id: 701, name: 'Sample Cell Group', leader_name: 'Preview Leader', members_count: 12, status: 'Active' }],
  groups: [
    { id: 601, name: 'Worship Ministry', leader_name: 'Preview Leader', member_count: 12, position_count: 3, open_task_count: 2, status: 'Active' },
    { id: 602, name: 'Community Care', leader_name: 'Preview Leader', member_count: 8, position_count: 2, open_task_count: 1, status: 'Active' },
  ],
  notifications: [],
  memberPortal: {
    profile: {
      id: 9001,
      member_id_formatted: 'PREVIEW-MEM-01',
      first_name: 'Preview',
      last_name: 'Member',
      email: 'preview.member@example.test',
      phone: '+639170000901',
      gender: 'Other',
      status: 'Active',
      join_date: '2026-01-04',
      address: 'Synthetic preview address',
      group: { id: 702, name: 'Young Adults Fellowship' },
      cellGroup: { id: 701, name: 'Sample Cell Group' },
    },
    finance: [
      {
        id: 951,
        member_id: 9001,
        category: { id: 902, name: 'Tithes' },
        transaction_date: '2026-12-13',
        description: 'Synthetic member giving record',
        receipt_number: 'PREVIEW-MEM-951',
        type: 'income',
        amount: 500,
        attachments: [],
      },
    ],
    registrations: {},
    assignments: [{
      id: 9701,
      service_id: 9501,
      Service: { id: 9501, title: 'Sunday Worship Service', service_date: '2026-12-20', service_time: '10:00', status: 'published' },
      ministryRole: { id: 702, name: 'Welcome Team' },
      confirmed: false,
    }, {
      id: 9711,
      service_id: 9502,
      Service: { id: 9502, title: 'Midweek Bible Study', service_date: '2026-12-22', service_time: '18:30', status: 'published' },
      ministryRole: { id: 702, name: 'Welcome Team' },
      confirmed: true,
    }],
    invites: [{
      id: 9702,
      Event: { id: 201, title: 'Sunday Worship Service', start_date: '2026-12-20', location: 'Manila Central Church' },
      ministryRole: { id: 702, name: 'Welcome Team' },
      response_status: 'pending',
    }],
    schedules: [
      { id: 9703, kind: 'practice', date: '2026-12-18', title: 'Welcome Team Practice', ministry: 'Welcome Team', startTime: '17:30', endTime: '18:30', location: 'Fellowship Hall' },
      { id: 9704, kind: 'cleaning', date: '2026-12-19', title: 'Sanctuary Preparation', ministry: 'Welcome Team', startTime: '09:00', location: 'Main Sanctuary' },
    ],
    attendance: [{ id: 9705, service_id: 9500, service_title: 'Sunday Worship Service', date: '2026-12-13', status: 'Present' }],
    completedReadings: ['2026-12-01', '2026-12-02'],
    announcements: [{ id: 9706, title: 'Welcome Team Gathering', body: 'Please meet in the fellowship hall before Sunday service.' }],
    activities: [{ id: 9707, title: 'Year-end Fellowship', activity_date: '2026-12-27', start_time: '16:00', location: 'Fellowship Hall', my_response: null }],
    messages: [{ id: 9708, direction: 'leader_to_member', body: 'Thank you for serving this Sunday.' }],
    feedback: [],
    substituteRequests: [{
      id: 9709,
      reason: 'Synthetic example request for preview review.',
      status: 'pending',
      created_at: '2026-12-12T08:00:00.000Z',
      assignment: { service_id: 9501, Service: { title: 'Sunday Worship Service' } },
      proposedSubstituteUser: null,
    }],
    substituteRequestSequence: 9710,
    qrIssued: false,
    serviceResponses: {},
  },
});

const readFixtures = () => {
  try {
    const saved = JSON.parse(window.localStorage.getItem(STORAGE_KEY) || 'null');
    if (!saved || typeof saved !== 'object') return initialFixtures();
    const defaults = initialFixtures();
    return {
      ...defaults,
      ...saved,
      memberPortal: { ...defaults.memberPortal, ...(saved.memberPortal || {}) },
    };
  } catch {
    return initialFixtures();
  }
};

const writeFixtures = (fixtures) => {
  try { window.localStorage.setItem(STORAGE_KEY, JSON.stringify(fixtures)); } catch { /* In-memory preview still works. */ }
};

export const getPreviewRole = () => {
  try {
    const role = window.localStorage.getItem(ROLE_KEY);
    return PREVIEW_ROLES.includes(role) ? role : PREVIEW_ROLES[0];
  } catch { return PREVIEW_ROLES[0]; }
};

export const setSavedPreviewRole = (role) => {
  const selected = PREVIEW_ROLES.includes(role) ? role : PREVIEW_ROLES[0];
  try { window.localStorage.setItem(ROLE_KEY, selected); } catch { /* Role selection is optional storage. */ }
  return selected;
};

export const createPreviewUser = (roleName = getPreviewRole()) => ({
  id: 9001,
  memberId: roleName === 'Member' ? 9001 : null,
  firstName: 'Preview',
  lastName: roleName === 'Member' ? 'Member' : 'Staff',
  name: `Preview ${roleName}`,
  email: `preview.${roleName.toLowerCase().replace(/[^a-z]+/g, '.')}@example.test`,
  roleName,
  status: 'Active',
  forcePasswordChange: false,
  leadsCellGroupId: roleName === 'Cell Group Leader' || roleName === 'Leader' ? 701 : null,
  leadsGroupId: roleName === 'Group Leader' ? 702 : null,
  leadsMinistryId: roleName === 'Ministry Leader' ? 601 : null,
  leaderAssignments: roleName === 'Leader' ? [{
    scopeType: 'cell_group', scopeId: 701, scopeKey: 'cell_group:701', teamName: 'Sample Cell Group', permissions: allPermissions,
  }] : [],
});

const baseEnvelope = (data, extra = {}) => ({ success: true, data, ...extra });

const normalizePath = (configOrUrl) => {
  const raw = typeof configOrUrl === 'string' ? configOrUrl : configOrUrl?.url || '/';
  const base = typeof configOrUrl === 'string' ? '' : (configOrUrl?.baseURL || '');
  const combined = /^https?:\/\//i.test(raw)
    ? raw
    : `${base.replace(/\/+$/, '')}/${raw.replace(/^\/+/, '')}`;
  const url = new URL(combined || '/', window.location.origin);
  const params = typeof configOrUrl === 'string' ? null : configOrUrl?.params;
  if (params && typeof params === 'object') {
    Object.entries(params).forEach(([key, value]) => {
      if (value === undefined || value === null) return;
      url.searchParams.set(key, String(value));
    });
  }
  if (url.origin !== window.location.origin || !url.pathname.startsWith('/api/')) {
    throw new Error('Preview requests are limited to same-origin /api routes.');
  }
  return { path: url.pathname.replace(/^\/api\/?/, '').replace(/\/+$/, ''), query: url.searchParams };
};

const bucketForPath = (path) => {
  const first = path.split('/')[0];
  const aliases = { member: 'members', members: 'members', users: 'users', events: 'events', event: 'events', attendance: 'attendance', inventory: 'inventory', finance: 'finance', ministries: 'ministries', ministry: 'ministries', cellgroups: 'cellgroups', groups: 'groups', notifications: 'notifications' };
  return aliases[first] || null;
};

const publicContent = {
  'home.hero-welcome': 'Welcome to Our',
  'home.hero-accent': 'Church',
  'home.copy-1': 'Join us in worship, fellowship, and service.',
  'home.copy-2': '“I shall not die, but live, and declare the works of the LORD.” — Psalm 118:17',
  'home.copy-3': 'A community rooted in faith, love, and mission.',
  'home.gatherings': [
    { title: 'Sunday Worship', day: 'Sunday', time: '10:00 AM', location: 'Manila Central Church' },
    { title: 'Midweek Bible Study', day: 'Tuesday', time: '6:30 PM', location: 'Fellowship Hall' },
  ],
};

const buildDashboardStats = (fixtures) => {
  const members = fixtures.members || [];
  const financeRecords = (fixtures.finance || []).map((record) => ({
    ...record,
    category: { name: record.type === 'income' ? 'Offering' : 'Church expense' },
  }));
  const totalThisMonth = financeRecords
    .filter((record) => record.type === 'income')
    .reduce((total, record) => total + Number(record.amount || 0), 0);
  const totalExpenseThisMonth = financeRecords
    .filter((record) => record.type === 'expense')
    .reduce((total, record) => total + Number(record.amount || 0), 0);
  const financeBalance = Math.round((totalThisMonth - totalExpenseThisMonth) * 100) / 100;
  const events = (fixtures.events || []).map((event) => ({
    ...event,
    start_date: event.start_date || event.date,
  }));
  const services = [
    { id: 801, title: 'Sunday Worship Service', service_date: '2026-12-20', service_time: '10:00' },
  ];
  const upcomingSchedules = [
    ...services.map((service) => ({
      id: `service-${service.id}`,
      kind: 'Service',
      title: service.title,
      date: service.service_date,
      time: service.service_time,
      detail: 'Regular worship service',
      path: `/services/${service.id}/attendance`,
    })),
    ...events.map((event) => ({
      id: `event-${event.id}`,
      kind: 'Event',
      title: event.title,
      date: event.start_date,
      time: event.start_time,
      detail: event.location || 'Church event',
      path: `/events/${event.id}`,
    })),
  ].sort((left, right) => String(left.date || '').localeCompare(String(right.date || '')));
  const attendanceTrend = [{
    service_id: 801,
    title: 'Sunday Worship Service',
    service_date: '2026-12-13',
    total: (fixtures.attendance || []).length,
    active: (fixtures.attendance || []).length,
    inactive: 0,
  }];

  return {
    members: {
      total: members.length,
      active: members.filter((member) => member.status === 'Active').length,
      newThisMonth: members.filter((member) => String(member.joined_date || '').startsWith('2026-12')).length,
    },
    finance: {
      totalThisMonth,
      totalExpenseThisMonth,
      netThisMonth: financeBalance,
      availableBalance: financeBalance,
      pendingExpenses: 0,
      recentRecords: financeRecords,
    },
    services: { upcoming: services.length, list: services },
    events: { upcoming: events },
    inventory: { pendingRequests: 1, lowStock: 1 },
    upcomingSchedules,
    attendanceOverview: attendanceTrend.map((row) => ({ ...row, delta: null })),
    attendanceTrend,
    cellGroupAbsences: [{
      cellGroupId: 701,
      cellGroupName: 'Sample Cell Group',
      totalMembers: 12,
      attended: (fixtures.attendance || []).length,
      absent: Math.max(0, 12 - (fixtures.attendance || []).length),
    }],
    latestService: {
      id: 801,
      title: 'Sunday Worship Service',
      service_date: '2026-12-13',
    },
    recentActivity: [{
      id: 901,
      label: 'Synthetic preview data loaded',
      actor: 'Preview Administrator',
      created_at: '2026-12-14T00:00:00.000Z',
    }],
    roleSummary: {
      scopeName: 'All systems',
      activeUsers: 2,
      todayAttendance: 2,
      membersInScope: 12,
      eligibleCandidates: 3,
      assignedTeamCount: 2,
      recordsThisMonth: financeRecords.length,
      pendingExpenses: 0,
      pendingArchives: 1,
      pendingInvites: 1,
      pendingRequests: 1,
      openFollowUps: 1,
      pendingCampaigns: 0,
    },
    synthetic: true,
  };
};

const memberPortalEvents = (fixtures, portal) => (fixtures.events || []).map((event) => {
  const registration = portal.registrations?.[String(event.id)] || null;
  const startDate = event.start_date || event.date || null;
  const capacity = Number(event.capacity) || null;
  const registrationCount = Number(event.registration_count ?? event.registrations_count ?? 0) + (registration ? 1 : 0);
  const deadline = event.registration_deadline || '2099-12-31';
  const deadlinePassed = deadline < new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Manila' });
  const category = event.category || (fixtures.eventCategories || []).find((item) => Number(item.id) === Number(event.category_id)) || null;

  return {
    ...event,
    start_date: startDate,
    end_date: event.end_date || startDate,
    registration_deadline: deadline,
    total_parking_slots: Number(event.total_parking_slots) || null,
    category,
    timing: 'upcoming',
    registration_count: registrationCount,
    is_registered: Boolean(registration),
    my_registration_id: registration ? registration.id : null,
    my_registered_at: registration ? registration.registered_at : null,
    my_seat_number: registration?.seat_number ?? null,
    my_parking_slot: registration?.parking_slot ?? null,
    seat_reserved_count: registration?.seat_number ? 1 : 0,
    parking_reserved_count: registration?.parking_slot ? 1 : 0,
    can_register: !registration && !deadlinePassed && (!capacity || registrationCount < capacity),
    can_cancel: Boolean(registration) && !deadlinePassed,
    can_update_reservation: Boolean(registration) && !deadlinePassed,
    deadline_passed: deadlinePassed,
  };
});

function memberPortalResponse(method, path, body, query, fixtures) {
  const portal = fixtures.memberPortal || initialFixtures().memberPortal;
  const submitted = body && typeof body === 'object' && !(body instanceof FormData) ? body : {};
  const now = new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Manila' });
  const events = memberPortalEvents(fixtures, portal);

  if (method === 'GET') {
    if (path === 'member-portal/profile') return baseEnvelope(portal.profile);
    if (path === 'member-portal/attendance') {
      return baseEnvelope({
        records: portal.attendance || [],
        total: (portal.attendance || []).length,
        attendanceRate: 0,
        totalServices: 0,
        attended: 0,
      });
    }
    if (path === 'member-portal/attendance-qr/history') return baseEnvelope({ records: [] });
    if (path === 'member-portal/attendance-qr') {
      return baseEnvelope(portal.qrIssued
        ? { available: true, version: 1, issued_at: '2026-12-14T00:00:00.000Z', synthetic: true }
        : { available: false, synthetic: true });
    }
    if (path === 'member-portal/finance') {
      const rows = portal.finance || [];
      const dateFrom = query.get('date_from');
      const dateTo = query.get('date_to');
      const filtered = rows.filter((record) => (!dateFrom || record.transaction_date >= dateFrom)
        && (!dateTo || record.transaction_date <= dateTo));
      const page = Math.max(1, Number(query.get('page') || 1));
      const limit = Math.max(1, Math.min(100, Number(query.get('limit') || 20)));
      return baseEnvelope({
        records: filtered.slice((page - 1) * limit, page * limit),
        total: filtered.length,
        page,
        limit,
        total_pages: Math.max(1, Math.ceil(filtered.length / limit)),
        ytdTotal: rows.reduce((sum, record) => sum + Number(record.amount || 0), 0),
      });
    }
    if (path === 'member-portal/events') return baseEnvelope(events);
    if (path === 'member-portal/services') {
      return baseEnvelope([{
        id: 9501,
        title: 'Sunday Worship Service',
        service_date: '2026-12-20',
        service_time: '10:00',
        status: 'published',
        capacity: 120,
      }]);
    }
    if (path === 'member-portal/ministry-assignments') return baseEnvelope(portal.assignments || []);
    if (path === 'member-portal/ministry-invites') return baseEnvelope(portal.invites || []);
    if (path === 'member-portal/schedule') {
      return baseEnvelope({
        assignments: portal.assignments || [],
        schedules: portal.schedules || [],
        invites: portal.invites || [],
      });
    }
    if (path === 'member-portal/memory-verse') {
      return baseEnvelope({
        group: portal.profile?.cellGroup?.name || 'Sample Cell Group',
        upcomingSunday: '2026-12-20',
        verse: { reference: 'Psalm 23:1', verse_text: 'The LORD is my shepherd; I shall not want.' },
      });
    }
    if (path === 'member-portal/bible-reading') {
      const month = query.get('month') || now.slice(0, 7);
      const [year, monthNumber] = month.split('-').map(Number);
      const monthLength = new Date(Date.UTC(year, monthNumber, 0)).getUTCDate();
      const completed = (portal.completedReadings || []).filter((date) => date.startsWith(`${month}-`));
      const days = Array.from({ length: monthLength }, (_, index) => {
        const date = `${month}-${String(index + 1).padStart(2, '0')}`;
        return {
          date,
          day: new Date(`${date}T00:00:00Z`).toLocaleDateString('en', { weekday: 'short', timeZone: 'UTC' }),
          ot: `Psalm ${index + 1}`,
          nt: `Mark ${index + 1}`,
          ps: `Proverbs ${((index + 1) % 31) + 1}`,
          placeholder: false,
        };
      });
      return baseEnvelope({
        month,
        year,
        today: now,
        days,
        completed: portal.completedReadings || [],
        count: completed.length,
        target: monthLength,
        percent: Math.round((completed.length / monthLength) * 100),
        year_target: 365,
        year_completed: (portal.completedReadings || []).length,
        proof: null,
        memoryVerse: {
          group: portal.profile?.cellGroup?.name || 'Sample Cell Group',
          upcomingSunday: '2026-12-20',
          verse: { reference: 'Psalm 23:1', verse_text: 'The LORD is my shepherd; I shall not want.' },
        },
      });
    }
    if (path === 'member-portal/engagement') {
      return baseEnvelope({
        ministry: { id: 702, name: 'Young Adults Fellowship' },
        announcements: portal.announcements || [],
        activities: portal.activities || [],
        messages: portal.messages || [],
        prayerRequests: portal.feedback || [],
        feedback: portal.feedback || [],
      });
    }

    const serviceMatch = path.match(/^member-portal\/services\/(\d+)$/);
    if (serviceMatch) return baseEnvelope({
      id: Number(serviceMatch[1]),
      title: 'Sunday Worship Service',
      service_date: '2026-12-20',
      service_time: '10:00',
      status: 'published',
      responses: [],
      member_response: null,
    });
    return baseEnvelope({ items: [], synthetic: true, message: 'No synthetic member portal fixture is registered for this route.' });
  }

  if (method === 'PUT' && path === 'member-portal/profile') {
    portal.profile = { ...portal.profile, ...submitted };
    fixtures.memberPortal = portal;
    writeFixtures(fixtures);
    return baseEnvelope(portal.profile);
  }

  if (method === 'POST' && path === 'member-portal/attendance-qr') {
    portal.qrIssued = true;
    fixtures.memberPortal = portal;
    writeFixtures(fixtures);
    return baseEnvelope({ available: true, version: 1, issued_at: '2026-12-14T00:00:00.000Z', synthetic: true });
  }

  const registerMatch = path.match(/^member-portal\/events\/(\d+)\/register$/);
  const cancelMatch = path.match(/^member-portal\/events\/(\d+)\/register\/cancel$/);
  const reservationMatch = path.match(/^member-portal\/events\/(\d+)\/reservation$/);
  if (method === 'POST' && registerMatch) {
    const eventId = registerMatch[1];
    portal.registrations[eventId] = {
      id: 9800 + Number(eventId),
      registered_at: new Date().toISOString(),
      seat_number: submitted.seat_number || null,
      parking_slot: submitted.parking_slot || null,
    };
    fixtures.memberPortal = portal;
    writeFixtures(fixtures);
    return baseEnvelope({ ...portal.registrations[eventId], event_id: Number(eventId), synthetic: true });
  }
  if (method === 'POST' && cancelMatch) {
    delete portal.registrations[cancelMatch[1]];
    fixtures.memberPortal = portal;
    writeFixtures(fixtures);
    return baseEnvelope({ message: 'Preview registration cancelled. No production record was changed.', synthetic: true });
  }
  if (method === 'PATCH' && reservationMatch) {
    const registration = portal.registrations[reservationMatch[1]];
    if (registration) {
      registration.seat_number = submitted.seat_number || null;
      registration.parking_slot = submitted.parking_slot || null;
      fixtures.memberPortal = portal;
      writeFixtures(fixtures);
    }
    return baseEnvelope({ ...(registration || {}), synthetic: true });
  }

  const confirmMatch = path.match(/^member-portal\/ministry-assignments\/(\d+)\/confirm$/);
  if (method === 'POST' && confirmMatch) {
    portal.assignments = (portal.assignments || []).map((assignment) => Number(assignment.id) === Number(confirmMatch[1])
      ? { ...assignment, confirmed: true }
      : assignment);
    fixtures.memberPortal = portal;
    writeFixtures(fixtures);
    return baseEnvelope({ message: 'Preview assignment confirmed.', synthetic: true });
  }

  const rsvpMatch = path.match(/^member-portal\/activities\/(\d+)\/rsvp$/);
  if (method === 'POST' && rsvpMatch) {
    portal.activities = (portal.activities || []).map((activity) => Number(activity.id) === Number(rsvpMatch[1])
      ? { ...activity, my_response: submitted.response, my_decline_reason: submitted.decline_reason || null }
      : activity);
    fixtures.memberPortal = portal;
    writeFixtures(fixtures);
    return baseEnvelope({ response: submitted.response, synthetic: true });
  }

  if (method === 'POST' && path === 'member-portal/feedback') {
    portal.feedback = [...(portal.feedback || []), {
      id: Date.now(),
      category: submitted.category || 'prayer_request',
      subject: submitted.subject || '',
      message: submitted.message || '',
      status: 'submitted',
      created_at: new Date().toISOString(),
    }];
    fixtures.memberPortal = portal;
    writeFixtures(fixtures);
    return baseEnvelope(portal.feedback[portal.feedback.length - 1]);
  }

  if (method === 'POST' && path === 'member-portal/messages') {
    const message = { id: Date.now(), direction: 'member_to_leader', body: submitted.body || '', created_at: new Date().toISOString() };
    portal.messages = [...(portal.messages || []), message];
    fixtures.memberPortal = portal;
    writeFixtures(fixtures);
    return baseEnvelope(message);
  }

  const readingMatch = path.match(/^member-portal\/bible-reading\/(\d{4}-\d{2}-\d{2})$/);
  if (readingMatch && ['POST', 'PUT'].includes(method)) {
    const date = readingMatch[1];
    const current = new Set(portal.completedReadings || []);
    const completed = method === 'POST' ? !current.has(date) : Boolean(submitted.completed);
    if (completed) current.add(date); else current.delete(date);
    portal.completedReadings = [...current];
    fixtures.memberPortal = portal;
    writeFixtures(fixtures);
    return baseEnvelope({ completed, year_target: 0, year_completed: current.size, proof: null, synthetic: true });
  }

  const serviceResponseMatch = path.match(/^member-portal\/services\/(\d+)\/respond$/);
  if (method === 'POST' && serviceResponseMatch) {
    portal.serviceResponses[serviceResponseMatch[1]] = submitted;
    fixtures.memberPortal = portal;
    writeFixtures(fixtures);
    return baseEnvelope({ ...submitted, synthetic: true });
  }

  return baseEnvelope({ message: 'Simulated in preview. No email, SMS, upload, or production record was changed.', synthetic: true });
}

function syntheticResponse(method, path, body = null, query = new URLSearchParams()) {
  const fixtures = readFixtures();
  const lower = path.toLowerCase();
  const segments = path.split('/').filter(Boolean);

  if (lower === 'auth/session') return baseEnvelope({ user: createPreviewUser(), permissions: allPermissions, forcePasswordChange: false });
  if (lower === 'auth/login') return baseEnvelope({ user: createPreviewUser(), permissions: allPermissions, forcePasswordChange: false });
  if (lower.startsWith('auth/')) return baseEnvelope({ message: 'Simulated in preview. No account email or password was changed.' });
  if (lower === 'public/stats') return baseEnvelope({
    cellGroups: fixtures.cellgroups.length,
    upcomingEvents: fixtures.events
      .filter((event) => event.lifecycle_status === 'published' && event.status === 'Upcoming' && event.start_date)
      .slice(0, 3)
      .map((event) => ({
        id: event.id, title: event.title, start_date: event.start_date,
        end_date: event.end_date || event.start_date, start_time: event.start_time,
        end_time: event.end_time, location: event.location, description: event.description,
        timing: 'upcoming',
      })),
  });
  if (lower === 'public/content') return baseEnvelope(publicContent);
  if (lower === 'public/media') return baseEnvelope({ channels: {} });
  if (lower.startsWith('member-portal/')) return memberPortalResponse(method, lower, body, query, fixtures);
  if (lower.startsWith('services/substitutes')) {
    const portal = fixtures.memberPortal || initialFixtures().memberPortal;
    if (method === 'GET' && lower === 'services/substitutes/mine') return baseEnvelope(portal.substituteRequests || []);
    if (method === 'GET' && lower === 'services/substitutes/eligible-services') {
      const pendingServiceIds = new Set((portal.substituteRequests || [])
        .filter((request) => request.status === 'pending')
        .map((request) => Number(request.assignment?.service_id)));
      const eligible = [
        { id: 9501, title: 'Sunday Worship Service', service_date: '2026-12-20', service_time: '10:00', status: 'published' },
        { id: 9502, title: 'Midweek Bible Study', service_date: '2026-12-22', service_time: '18:30', status: 'published' },
      ].filter((service) => !pendingServiceIds.has(service.id));
      return baseEnvelope(eligible);
    }
    if (method === 'GET' && lower === 'services/substitutes/replacements') {
      const search = String(query.get('q') || '').trim().toLowerCase();
      const candidates = [
        { id: 9101, first_name: 'Ari', last_name: 'Preview', email: 'ari.preview@example.test', status: 'Active' },
        { id: 9102, first_name: 'Sam', last_name: 'Synthetic', email: 'sam.synthetic@example.test', status: 'Active' },
      ];
      return baseEnvelope(candidates.filter((member) => `${member.first_name} ${member.last_name}`.toLowerCase().includes(search)));
    }
    if (method === 'POST' && lower === 'services/substitutes') {
      const request = {
        id: portal.substituteRequestSequence || 9710,
        reason: body?.reason || 'Synthetic preview request.',
        status: 'pending',
        created_at: new Date().toISOString(),
        assignment: { service_id: Number(body?.service_id) || 9501, Service: { title: 'Sunday Worship Service' } },
        proposedSubstituteUser: body?.proposed_member_id
          ? { member: { first_name: 'Ari', last_name: 'Preview' } }
          : null,
      };
      portal.substituteRequestSequence = request.id + 1;
      portal.substituteRequests = [...(portal.substituteRequests || []), request];
      fixtures.memberPortal = portal;
      writeFixtures(fixtures);
      return baseEnvelope(request);
    }
    return baseEnvelope([]);
  }
  const inviteResponse = lower.match(/^events\/invites\/(\d+)\/respond$/);
  if (method === 'PATCH' && inviteResponse) {
    const portal = fixtures.memberPortal || initialFixtures().memberPortal;
    portal.invites = (portal.invites || []).map((invite) => Number(invite.id) === Number(inviteResponse[1])
      ? { ...invite, response_status: body?.response_status || 'responded' }
      : invite);
    fixtures.memberPortal = portal;
    writeFixtures(fixtures);
    return baseEnvelope({ response_status: body?.response_status, synthetic: true });
  }
  if (lower.startsWith('dashboard')) return baseEnvelope(buildDashboardStats(fixtures));
  if (method === 'GET' && lower === 'events/categories') return baseEnvelope(fixtures.eventCategories);
  if (method === 'GET' && lower === 'finance/categories') return baseEnvelope(fixtures.financeCategories);
  if (method === 'GET' && lower === 'finance/summary') {
    const totals = new Map();
    fixtures.finance.filter((record) => record.type === 'income').forEach((record) => {
      const category = fixtures.financeCategories.find((entry) => Number(entry.id) === Number(record.category_id));
      if (!category) return;
      const current = totals.get(category.id) || { category, total_amount: 0, count: 0 };
      current.total_amount += Number(record.amount || 0);
      current.count += 1;
      totals.set(category.id, current);
    });
    return baseEnvelope([...totals.values()].map((row) => ({
      category_id: row.category.id,
      category: { id: row.category.id, name: row.category.name },
      total_amount: row.total_amount,
      count: row.count,
    })));
  }
  if (method === 'GET' && lower === 'finance/members/search') {
    const search = String(query.get('q') || '').trim().toLowerCase();
    const limit = Math.max(1, Math.min(20, Number(query.get('limit') || 6)));
    const members = fixtures.members.filter((member) => {
      const name = `${member.first_name || ''} ${member.last_name || ''}`.toLowerCase();
      return !search || name.includes(search) || String(member.email || '').toLowerCase().includes(search);
    });
    return baseEnvelope(members.slice(0, limit));
  }
  if (method === 'GET' && lower === 'ministry/roles') {
    return baseEnvelope(fixtures.groups.map(({ id, name, status }) => ({ id, name, status, category: 'Service Team' })));
  }
  if (method === 'GET' && lower === 'members/dropdowns/groups') return baseEnvelope(fixtures.ministries);
  if (method === 'GET' && lower === 'members/dropdowns/cell-groups') return baseEnvelope(fixtures.cellgroups);
  if (lower === 'events/my-assignments') {
    const event = fixtures.events[0];
    return baseEnvelope(event ? [{
      event: { ...event, start_date: event.start_date || event.date },
      duties: ['Welcome team'],
    }] : []);
  }

  const bucket = bucketForPath(path);
  if (!bucket) return baseEnvelope({ items: [], synthetic: true, message: 'No synthetic fixture is registered for this route.' });
  let rows = fixtures[bucket] || [];

  if (method === 'GET') {
    if (lower.endsWith('/finance-queue')) {
      return baseEnvelope({ budgets: [], advances: [], liquidations: [] });
    }
    if (lower.includes('options') || lower.includes('search')) rows = fixtures.members;
    if (lower === 'members') {
      const page = Math.max(1, Number(query.get('page') || 1));
      const limit = Math.max(1, Math.min(100, Number(query.get('limit') || 20)));
      const filtered = fixtures.members.filter((member) => {
        const search = query.get('search')?.toLowerCase();
        const status = query.get('status');
        return (!search || JSON.stringify(member).toLowerCase().includes(search))
          && (!status || member.status === status);
      });
      return baseEnvelope({
        members: filtered.slice((page - 1) * limit, page * limit),
        total: filtered.length,
        total_pages: Math.max(1, Math.ceil(filtered.length / limit)),
      });
    }
    if (lower === 'events') {
      const page = Math.max(1, Number(query.get('page') || 1));
      const limit = Math.max(1, Math.min(100, Number(query.get('limit') || 20)));
      const filtered = fixtures.events.filter((event) => {
        const search = query.get('search')?.toLowerCase();
        const status = query.get('status');
        const categoryId = query.get('category_id');
        return (!search || JSON.stringify(event).toLowerCase().includes(search))
          && (!status || event.status === status)
          && (!categoryId || String(event.category_id) === categoryId);
      });
      const statusCounts = { All: fixtures.events.length, Draft: 0, Upcoming: 0, Ongoing: 0, Completed: 0, Cancelled: 0 };
      fixtures.events.forEach((event) => {
        const status = event.status in statusCounts ? event.status : 'Upcoming';
        statusCounts[status] += 1;
      });
      return baseEnvelope({
        events: filtered.slice((page - 1) * limit, page * limit),
        total: filtered.length,
        total_pages: Math.max(1, Math.ceil(filtered.length / limit)),
        status_counts: statusCounts,
      });
    }
    if (lower === 'finance') {
      const page = Math.max(1, Number(query.get('page') || 1));
      const limit = Math.max(1, Math.min(100, Number(query.get('limit') || 20)));
      const categoryId = query.get('category_id');
      const dateFrom = query.get('date_from');
      const dateTo = query.get('date_to');
      const search = query.get('search')?.toLowerCase();
      const filtered = fixtures.finance
        .filter((record) => record.type === 'income')
        .filter((record) => (!categoryId || String(record.category_id) === categoryId)
          && (!dateFrom || record.transaction_date >= dateFrom)
          && (!dateTo || record.transaction_date <= dateTo)
          && (!search || JSON.stringify(record).toLowerCase().includes(search)))
        .sort((left, right) => String(right.transaction_date || '').localeCompare(String(left.transaction_date || '')));
      const records = filtered.slice((page - 1) * limit, page * limit).map((record) => ({
        ...record,
        category: record.category || fixtures.financeCategories.find((category) => Number(category.id) === Number(record.category_id)) || null,
        Member: record.Member || fixtures.members.find((member) => Number(member.id) === Number(record.member_id)) || null,
        attachments: record.attachments || [],
      }));
      return baseEnvelope({
        records,
        total: filtered.length,
        total_pages: Math.ceil(filtered.length / limit),
      });
    }
    if (segments.length > 1 && /^\d+$/.test(segments[1])) {
      const row = rows.find((entry) => String(entry.id) === segments[1]);
      return baseEnvelope(row || rows[0] || null);
    }
    if (lower.includes('summary') || lower.includes('stats') || lower.includes('totals')) {
      return baseEnvelope({ total: rows.length, active: rows.filter((row) => row.status === 'Active').length, synthetic: true });
    }
    const page = Math.max(1, Number(query.get('page') || 1));
    const limit = Math.max(1, Math.min(100, Number(query.get('limit') || 100)));
    const filtered = rows.filter((row) => {
      const search = query.get('search')?.toLowerCase();
      return !search || JSON.stringify(row).toLowerCase().includes(search);
    });
    return baseEnvelope(filtered.slice((page - 1) * limit, page * limit), { pagination: { page, limit, total: filtered.length, totalPages: Math.max(1, Math.ceil(filtered.length / limit)) } });
  }

  if (method === 'DELETE') {
    const id = segments[segments.length - 1];
    fixtures[bucket] = rows.filter((row) => String(row.id) !== id);
    writeFixtures(fixtures);
    return baseEnvelope({ id, removed: true, synthetic: true });
  }

  const submitted = typeof body === 'object' && body ? body : {};
  const id = Number(submitted.id) || Math.max(0, ...rows.map((row) => Number(row.id) || 0)) + 1;
  const current = rows.find((row) => Number(row.id) === id) || {};
  const record = { ...current, ...submitted, id, synthetic: true };
  const nextRows = method === 'POST' ? [...rows, record] : rows.map((row) => Number(row.id) === id ? record : row);
  fixtures[bucket] = nextRows;
  writeFixtures(fixtures);
  return baseEnvelope(record);
}

const axiosAdapter = async (config) => {
  let location;
  try { location = normalizePath(config); }
  catch (error) {
    throw new AxiosError(error.message, AxiosError.ERR_BAD_REQUEST, config);
  }

  const method = String(config.method || 'get').toUpperCase();
  let body = config.data;
  if (typeof body === 'string') {
    try { body = JSON.parse(body); } catch { body = {}; }
  }
  const result = syntheticResponse(method, location.path, body, location.query);
  const previewQr = location.path === 'member-portal/attendance-qr/image.png';
  const qrSvg = '<svg xmlns="http://www.w3.org/2000/svg" width="320" height="320" viewBox="0 0 320 320"><rect width="320" height="320" rx="18" fill="#f8fafc"/><rect x="18" y="18" width="284" height="284" rx="12" fill="#fff" stroke="#cbd5e1" stroke-width="4"/><text x="160" y="135" text-anchor="middle" font-family="Arial,sans-serif" font-size="24" font-weight="700" fill="#005599">SYNTHETIC</text><text x="160" y="173" text-anchor="middle" font-family="Arial,sans-serif" font-size="18" fill="#334155">PREVIEW ONLY</text><text x="160" y="215" text-anchor="middle" font-family="Arial,sans-serif" font-size="14" fill="#64748b">Not a scannable attendance QR</text></svg>';
  const data = config.responseType === 'blob'
    ? new Blob([previewQr ? qrSvg : JSON.stringify(result)], { type: previewQr ? 'image/svg+xml' : 'application/json' })
    : JSON.stringify(result);
  return { data, status: 200, statusText: 'OK', headers: { 'content-type': previewQr ? 'image/svg+xml' : 'application/json' }, config, request: null };
};

export const enablePreviewApi = () => {
  if (typeof window === 'undefined' || window.__MCC_PREVIEW_API_ENABLED__) return;
  window.__MCC_PREVIEW_API_ENABLED__ = true;
  axios.defaults.adapter = axiosAdapter;
  axiosInstance.defaults.adapter = axiosAdapter;

  const nativeFetch = window.fetch.bind(window);
  window.fetch = (input, init = {}) => {
    let route;
    try { route = normalizePath(typeof input === 'string' ? input : input.url); }
    catch { return Promise.reject(new TypeError('Preview requests are limited to same-origin /api routes.')); }
    const method = String(init.method || input?.method || 'GET').toUpperCase();
    let body = init.body;
    if (typeof body === 'string') {
      try { body = JSON.parse(body); } catch { body = {}; }
    }
    const payload = syntheticResponse(method, route.path, body, route.query);
    const responseText = JSON.stringify(payload);
    return Promise.resolve({
      ok: true,
      status: 200,
      statusText: 'OK',
      headers: { get: (name) => name.toLowerCase() === 'content-type' ? 'application/json' : null },
      json: async () => payload,
      text: async () => responseText,
    });
  };

  // Keep the reference for diagnostics and allow reset without page reload.
  window.__MCC_PREVIEW_NATIVE_FETCH__ = nativeFetch;
};

export const resetPreviewData = () => {
  try {
    window.localStorage.removeItem(STORAGE_KEY);
    window.localStorage.setItem(ROLE_KEY, PREVIEW_ROLES[0]);
  } catch { /* Preview resets to seeded in-memory data on the next read. */ }
  window.location.reload();
};
