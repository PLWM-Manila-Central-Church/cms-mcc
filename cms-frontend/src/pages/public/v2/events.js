// Pure helpers for the live events feed. Kept out of components so the
// dedupe and formatting rules are testable without a DOM.

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

const normalise = (value) => String(value || '').trim().toLowerCase();

/** Drops recurring service instances, which already appear in "This Week". */
export function dedupeEvents(events, recurringTitles = []) {
  const recurring = new Set(recurringTitles.map(normalise));
  return (events || []).filter((event) => !recurring.has(normalise(event?.title)));
}

/** '2026-11-19' → 'Nov 19'. Parsed from parts so no timezone shift occurs. */
export function formatEventDate(event) {
  const parse = (value) => {
    if (!value) return null;
    const [y, m, d] = String(value).split('-').map(Number);
    if (!y || !m || !d) return null;
    return { y, m, d };
  };

  const start = parse(event?.start_date);
  if (!start) return '';
  const startLabel = `${MONTHS[start.m - 1]} ${start.d}`;

  const end = parse(event?.end_date);
  if (!end || (end.y === start.y && end.m === start.m && end.d === start.d)) return startLabel;

  if (end.y !== start.y) return `${startLabel}, ${start.y} – ${MONTHS[end.m - 1]} ${end.d}, ${end.y}`;
  if (end.m !== start.m) return `${startLabel} – ${MONTHS[end.m - 1]} ${end.d}`;
  return `${startLabel}–${end.d}`;
}

/** '19:00:00' → '7:00 PM'; anything unparseable → null. */
export function formatEventTime(event) {
  const raw = event?.start_time;
  if (!raw) return null;
  const [hours, minutes] = String(raw).split(':').map(Number);
  if (!Number.isFinite(hours) || !Number.isFinite(minutes)) return null;
  if (hours > 23 || minutes > 59) return null;

  const suffix = hours >= 12 ? 'PM' : 'AM';
  const hour12 = hours % 12 === 0 ? 12 : hours % 12;
  return `${hour12}:${String(minutes).padStart(2, '0')} ${suffix}`;
}

/** Category fallbacks — the feed carries no image field. */
export const EVENT_GRADIENTS = [
  'linear-gradient(135deg,#0B2447,#1A3D72)',
  'linear-gradient(135deg,#14305E,#0B2447)',
  'linear-gradient(135deg,#1a3d2e,#0f2416)',
  'linear-gradient(135deg,#4a1a1a,#2d0f0f)',
  'linear-gradient(135deg,#1a3a5e,#0f1e3a)',
];
