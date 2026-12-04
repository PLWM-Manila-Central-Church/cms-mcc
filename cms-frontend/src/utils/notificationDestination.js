export function notificationDestination(notification, roleName, portal = false) {
  const { reference_id: id, reference_type: type } = notification || {};
  if (!id || !type) return null;
  if (portal || roleName === 'Member') {
    return {
      event: '/portal?tab=events',
      service: '/portal?tab=events',
      ministry_invite: '/portal?tab=events',
      event_assignment: '/portal?tab=events',
      event_finance: '/portal?tab=events',
      bible_reading_proof: '/portal?tab=bible',
      attendance: '/portal?tab=attendance',
    }[type] || null;
  }
  if (type === 'event' || type === 'event_assignment') {
    return roleName === 'Finance Team' ? '/dashboard#my-event-assignments' : `/events/${id}`;
  }
  if (type === 'event_finance') return roleName === 'Finance Team' ? '/finance/approvals#event-finance' : `/events/${id}`;
  if (['expense', 'finance_expense'].includes(type)) return '/finance/approvals';
  if (type === 'inventory_request') return `/inventory?requestId=${id}`;
  if (type === 'inventory_item') return '/inventory';
  if (type === 'bible_reading_proof') return '/bible-reading';
  if (type === 'attendance') return '/attendance';
  if (type === 'attendance_batch') return `/attendance/qr?session_id=${id}`;
  if (type === 'ministry_invite') return `/events/${id}`;
  if (type === 'follow_up') return `/outreach?case=${id}`;
  if (type === 'service') return '/services';
  return null;
}
