import { useCallback, useState } from 'react';
import axiosInstance from '../../api/axiosInstance';
import { apiErrorMessage } from '../../utils/apiErrorMessage';
import { displayMemberName } from '../../utils/displayIdentity';
import { useConfirmation } from '../../context/ConfirmationContext';
import SearchableMemberPicker from '../common/SearchableMemberPicker';

const row = { display: 'flex', flexWrap: 'wrap', alignItems: 'end', gap: 8, marginBlock: 8 };
const field = { display: 'grid', flex: '1 1 165px', gap: 4, minWidth: 0 };

export async function searchEventMembers(search) {
  const res = await axiosInstance.get('/members', { params: { search, status: 'Active', limit: 12 } });
  return res.data?.data?.members || [];
}

export default function EventAssignmentManager({ eventId, workspace, canEdit, onSaved }) {
  const { confirm } = useConfirmation();
  const [coordinatorId, setCoordinatorId] = useState('');
  const [accountId, setAccountId] = useState('');
  const [memberId, setMemberId] = useState('');
  const [committeeId, setCommitteeId] = useState('');
  const [duty, setDuty] = useState('');
  const [programRole, setProgramRole] = useState('');
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');

  const searchAccounts = useCallback(async (search) => {
    const res = await axiosInstance.get('/events/assignee-search', { params: { q: search } });
    return (res.data?.data || []).map((account) => ({ id: account.id, first_name: account.label }));
  }, []);

  const save = async (path, body, method = 'post') => {
    if (pending) return;
    setPending(true);
    setError('');
    try {
      await axiosInstance[method](`/events/${eventId}/${path}`, body);
      await onSaved();
      return true;
    } catch (err) { setError(apiErrorMessage(err, 'Could not update the assignment.')); }
    finally { setPending(false); }
  };

  const cancel = async (message, path, body, method) => {
    const ok = await confirm({ title: 'Remove assignment?', message, confirmLabel: 'Remove assignment', tone: 'danger' });
    if (ok) await save(path, body, method);
  };

  return (
    <section aria-labelledby="event-assignments-title" style={{ marginTop: 18, borderTop: '1px solid var(--mcc-border, #e2e8f0)', paddingTop: 12 }}>
      <h3 id="event-assignments-title">Event duties</h3>
      {error && <p role="alert">{error}</p>}
      <p><strong>Coordinator</strong> {workspace.coordinator?.label || 'Unassigned'}</p>
      {canEdit && <form style={row} onSubmit={async (e) => { e.preventDefault(); if (await save('coordinator', { user_id: Number(coordinatorId) }, 'put')) setCoordinatorId(''); }}>
        <div style={field}><SearchableMemberPicker value={coordinatorId} onChange={setCoordinatorId} searchMembers={searchAccounts} placeholder="Search active accounts" ariaLabel="Find a coordinator account" disabled={pending} /></div>
        <button type="submit" className="mcc-btn-secondary" disabled={!coordinatorId || pending}>Set coordinator</button>
        {workspace.coordinator && <button type="button" className="mcc-btn-secondary" disabled={pending} onClick={() => cancel('The assigned coordinator will be notified.', 'coordinator', { user_id: null }, 'put')}>Remove coordinator</button>}
      </form>}

      <h4>Staff duties</h4>
      {canEdit && <form style={row} onSubmit={async (e) => { e.preventDefault(); if (await save('staff-assignments', { user_id: Number(accountId), duty })) { setAccountId(''); setDuty(''); } }}>
        <div style={field}><SearchableMemberPicker value={accountId} onChange={setAccountId} searchMembers={searchAccounts} placeholder="Search active accounts" ariaLabel="Find a staff assignee" disabled={pending} /></div>
        <label style={field}>Duty<input className="mcc-input" value={duty} onChange={(e) => setDuty(e.target.value)} maxLength={120} required /></label>
        <button type="submit" className="mcc-btn-primary" disabled={!accountId || pending}>Assign duty</button>
      </form>}
      {!workspace.staff_assignments?.length && <p>No staff duties assigned.</p>}
      <ul style={{ paddingInlineStart: 18 }}>
        {(workspace.staff_assignments || []).map((assignment) => <li key={assignment.id} style={{ marginBottom: 5, overflowWrap: 'anywhere' }}>
          {assignment.label} · {assignment.duty}{' '}
          {canEdit && <button type="button" className="mcc-btn-secondary" disabled={pending} onClick={() => cancel('The assigned person will be notified.', `staff-assignments/${assignment.id}/cancel`)}>Remove</button>}
        </li>)}
      </ul>

      <h4>Committee and program roles</h4>
      {canEdit && <form style={row} onSubmit={async (e) => {
        e.preventDefault();
        if (await save('assignments', { member_id: Number(memberId), committee_id: committeeId ? Number(committeeId) : null, role_title: programRole })) {
          setMemberId(''); setProgramRole('');
        }
      }}>
        <div style={field}><SearchableMemberPicker value={memberId} onChange={setMemberId} searchMembers={searchEventMembers} ariaLabel="Find a program volunteer" disabled={pending} /></div>
        <label style={field}>Committee<select className="mcc-input" value={committeeId} onChange={(e) => setCommitteeId(e.target.value)}>
          <option value="">General program</option>
          {(workspace.committees || []).map((committee) => <option key={committee.id} value={committee.id}>{committee.name}</option>)}
        </select></label>
        <label style={field}>Role title<input className="mcc-input" value={programRole} onChange={(e) => setProgramRole(e.target.value)} maxLength={120} required /></label>
        <button type="submit" className="mcc-btn-primary" disabled={!memberId || pending}>Assign role</button>
      </form>}
      {!workspace.assignments?.some((assignment) => assignment.status !== 'cancelled') && <p>No program roles assigned.</p>}
      <ul style={{ paddingInlineStart: 18 }}>
        {(workspace.assignments || []).filter((assignment) => assignment.status !== 'cancelled').map((assignment) => <li key={assignment.id} style={{ marginBottom: 5, overflowWrap: 'anywhere' }}>
          {displayMemberName(assignment.member)} · {assignment.role_title}{assignment.committee ? ` · ${assignment.committee.name}` : ''} · {assignment.status}{' '}
          {canEdit && <button type="button" className="mcc-btn-secondary" disabled={pending} onClick={() => cancel('The assigned member will be notified if they have an account.', `assignments/${assignment.id}/status`, { status: 'cancelled' }, 'patch')}>Remove</button>}
        </li>)}
      </ul>
    </section>
  );
}
