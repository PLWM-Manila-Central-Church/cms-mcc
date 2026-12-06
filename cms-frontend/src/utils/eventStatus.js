const OPEN_STATUSES = ['Upcoming', 'Ongoing'];

const STATUS_META = {
  Draft: { bg: '#f1f5f9', color: '#475569', label: 'Private draft' },
  Happening: { bg: '#e8f4fd', color: '#005599', label: 'Happening now' },
  Upcoming: { bg: '#dcfce7', color: '#15803d', label: 'Upcoming' },
  Ongoing: { bg: '#e8f4fd', color: '#005599', label: 'Ongoing' },
  Past: { bg: '#f1f5f9', color: '#475569', label: 'Past event' },
  Completed: { bg: '#f1f5f9', color: '#475569', label: 'Completed' },
  Cancelled: { bg: '#fef2f2', color: '#dc2626', label: 'Cancelled' },
};

const STATUS_BY_TIMING = {
  upcoming: 'Upcoming',
  current: 'Happening',
  past: 'Past',
  cancelled: 'Cancelled',
};

export const normalizeEventStatus = (status) => {
  const key = String(status || '').trim().toLowerCase();

  if (key === 'draft' || key === 'published' || key === 'upcoming') return 'Upcoming';
  if (key === 'ongoing') return 'Ongoing';
  if (key === 'completed') return 'Completed';
  if (key === 'cancelled' || key === 'canceled') return 'Cancelled';

  return 'Upcoming';
};

export const getEventWorkflowStatus = (event) =>
  event?.lifecycle_status === 'draft' ? 'Draft' : normalizeEventStatus(event?.status);

export const getEventStatusMeta = (event) => {
  const status = getEventWorkflowStatus(event);
  if (!OPEN_STATUSES.includes(status)) return STATUS_META[status];
  return STATUS_META[STATUS_BY_TIMING[event?.timing] ?? status];
};

export const isEventOpenForRegistration = (event) =>
  Boolean(event) && OPEN_STATUSES.includes(getEventWorkflowStatus(event))
  && ![null, 'past', 'cancelled'].includes(event.timing);
