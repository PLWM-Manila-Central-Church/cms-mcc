import { useEffect, useRef, useState } from 'react';
import axiosInstance from '../../api/axiosInstance';
import { displayMemberName } from '../../utils/displayIdentity';
import { apiErrorMessage } from '../../utils/apiErrorMessage';
import ModalDialog from '../common/ModalDialog';
import SearchableMemberPicker from '../common/SearchableMemberPicker';

const path = '/users/member-activation';
const stack = { display: 'grid', gap: 12 };
const actions = { display: 'flex', gap: 8, flexWrap: 'wrap' };
const listItem = { padding: '8px 0', overflowWrap: 'anywhere' };

export default function MemberActivationAdminDialog({ onClose }) {
  const [mode, setMode] = useState('review');
  const [queue, setQueue] = useState(null);
  const [request, setRequest] = useState(null);
  const [memberId, setMemberId] = useState('');
  const [reason, setReason] = useState('');
  const [members, setMembers] = useState([]);
  const [preview, setPreview] = useState(null);
  const [sent, setSent] = useState(null);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const found = useRef(new Map());

  const refreshQueue = async () => {
    const { data } = await axiosInstance.get(path);
    setQueue(data.data);
  };

  useEffect(() => {
    refreshQueue().catch((err) => setError(apiErrorMessage(err, 'Could not load activation requests.')));
  }, []);

  const searchMembers = useRef(async (search) => {
    const { data } = await axiosInstance.get('/members/options', { params: { search, status: 'Active', limit: 10 } });
    for (const member of data.data || []) found.current.set(Number(member.id), member);
    return data.data || [];
  }).current;

  const run = async (work) => {
    if (busy) return;
    setBusy(true);
    setMessage('');
    setError('');
    try { await work(); } catch (err) { setError(apiErrorMessage(err, 'Could not finish this activation action.')); }
    finally { setBusy(false); }
  };

  const updateMembers = (update) => {
    setMembers(update);
    setPreview(null);
    setSent(null);
  };

  const review = (decision) => run(async () => {
    const { data } = await axiosInstance.post(`${path}/${request.id}/review`, {
      decision, reason: reason.trim(), ...(decision === 'approve' && { member_id: Number(memberId) }),
    });
    setMessage(decision === 'decline' ? 'Request declined.' : data.data.email_sent
      ? 'Contact approved. A new activation link was sent.' : 'Contact approved. Email could not be sent. Retry from the review queue.');
    setRequest(null);
    await refreshQueue();
  });

  return (
    <ModalDialog open onClose={busy ? undefined : onClose} title="Member activation" maxWidth={680}>
      <div style={stack}>
        <div style={actions} role="group" aria-label="Member activation views">
          <button type="button" className={mode === 'review' ? 'mcc-btn-primary' : 'mcc-btn-secondary'} aria-pressed={mode === 'review'} disabled={busy} onClick={() => setMode('review')}>Review requests</button>
          <button type="button" className={mode === 'invite' ? 'mcc-btn-primary' : 'mcc-btn-secondary'} aria-pressed={mode === 'invite'} disabled={busy} onClick={() => setMode('invite')}>Bulk invitations</button>
        </div>
        {error && <p role="alert" style={{ color: '#b91c1c', margin: 0 }}>{error}</p>}
        {message && <p role="status" style={{ margin: 0 }}>{message}</p>}
        {mode === 'review' ? (
          <>
            {!!queue?.duplicate_links?.length && (
              <div role="status">
                <strong>Review duplicate account links</strong>
                <ul>{queue.duplicate_links.map((row) => <li key={row.member_id}>Member #{row.member_id} has {row.account_count} linked accounts.</li>)}</ul>
              </div>
            )}
            {!queue && !error && <p role="status">Loading requests…</p>}
            {queue?.requests?.length === 0 && <p>No verified requests need review.</p>}
            {!!queue?.requests?.length && (
              <ul style={{ margin: 0, paddingLeft: 20 }}>
                {queue.requests.map((row) => (
                  <li key={row.id} style={listItem}>
                    <strong>{row.requested_name}</strong> · {row.email} · {row.status === 'approved' ? 'Approved, awaiting activation' : 'Needs review'}
                    <div><button type="button" className="mcc-btn-secondary" disabled={busy} onClick={() => { setRequest(row); setMemberId(''); setReason(''); setError(''); }}>Review {row.requested_name}</button></div>
                  </li>
                ))}
              </ul>
            )}
            {request && (
              <section style={{ ...stack, paddingTop: 12, borderTop: '1px solid var(--mcc-border)' }} aria-labelledby="activation-review-title">
                <h3 id="activation-review-title" style={{ margin: 0 }}>Review {request.requested_name}</h3>
                <p style={{ margin: 0 }}>Confirm the member’s identity before approving {request.email} for their login.</p>
                <SearchableMemberPicker key={request.id} searchMembers={searchMembers} value={memberId} onChange={setMemberId} ariaLabel="Find active member for this request" disabled={busy} />
                <label style={stack}>Review reason
                  <textarea value={reason} onChange={(event) => setReason(event.target.value)} maxLength={500} rows={2} />
                </label>
                <div style={actions}>
                  <button type="button" className="mcc-btn-primary" disabled={busy || !memberId || reason.trim().length < 5} onClick={() => review('approve')}>Approve and email link</button>
                  <button type="button" className="mcc-btn-secondary" disabled={busy || reason.trim().length < 5} onClick={() => review('decline')}>Decline request</button>
                </div>
              </section>
            )}
          </>
        ) : (
          <>
            <p style={{ margin: 0 }}>Select up to 25 members. Review their roster emails before approving them for invitations.</p>
            <SearchableMemberPicker searchMembers={searchMembers} excludeIds={members.map((row) => row.id)} ariaLabel="Find members to invite" disabled={busy || members.length >= 25} onChange={(id) => {
              const member = found.current.get(Number(id));
              if (member) updateMembers((current) => [...current, member]);
            }} />
            {!!members.length && <ul style={{ margin: 0, paddingLeft: 20 }}>
              {members.map((row) => <li key={row.id} style={listItem}>{displayMemberName(row)} <button type="button" className="mcc-btn-secondary" aria-label={`Remove ${displayMemberName(row)}`} disabled={busy} onClick={() => updateMembers((current) => current.filter((item) => item.id !== row.id))}>Remove</button></li>)}
            </ul>}
            {preview && <ul style={{ margin: 0, paddingLeft: 20 }} aria-label="Invitation preview">
              {preview.map((row) => <li key={row.member_id} style={listItem}><strong>{row.name || `Member #${row.member_id}`}</strong> · {row.email || 'No email'} · {row.eligible ? 'Ready to invite' : row.reason}</li>)}
            </ul>}
            {sent && <ul style={{ margin: 0, paddingLeft: 20 }} aria-label="Invitation results">
              {sent.map((row) => <li key={row.member_id} style={listItem}>{row.name || `Member #${row.member_id}`} · {row.email_sent ? 'Email sent' : row.reason || 'Email delivery failed. Retry when mail is available.'}</li>)}
            </ul>}
            <div style={actions}>
              <button type="button" className="mcc-btn-secondary" disabled={busy || !members.length} onClick={() => run(async () => {
                const { data } = await axiosInstance.post(`${path}/invitations/preview`, { member_ids: members.map((row) => row.id) });
                setSent(null);
                setPreview(data.data);
              })}>Preview invitations</button>
              <button type="button" className="mcc-btn-primary" disabled={busy || !preview?.some((row) => row.eligible)} onClick={() => run(async () => {
                const member_ids = preview.filter((row) => row.eligible).map((row) => row.member_id);
                const { data } = await axiosInstance.post(`${path}/invitations`, { member_ids });
                setSent(data.data);
                setPreview(null);
              })}>Approve emails and send invitations</button>
            </div>
          </>
        )}
      </div>
    </ModalDialog>
  );
}
