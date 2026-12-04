import { useCallback, useEffect, useState } from 'react';
import axiosInstance from '../../api/axiosInstance';
import ModalDialog from '../../components/common/ModalDialog';
import SearchableMemberPicker from '../../components/common/SearchableMemberPicker';

const yesterday = () => new Date(Date.now() - 86400000).toLocaleDateString('en-CA', { timeZone: 'Asia/Manila' });
const occurrenceKey = (row) => `${row.activity_type}-${row.activity_id}-${row.session_id || ''}`;
const errorMessage = (failure, fallback) => failure.response?.data?.error?.message || failure.response?.data?.message || fallback;

export default function PastAttendanceDialog({ onClose, onSaved }) {
  const [date, setDate] = useState(yesterday);
  const [choices, setChoices] = useState(null);
  const [occurrence, setOccurrence] = useState('');
  const [memberId, setMemberId] = useState('');
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!date) return undefined;
    const controller = new AbortController();
    setChoices(null); setOccurrence(''); setError('');
    axiosInstance.get('/attendance/historical/occurrences', { params: { date }, signal: controller.signal })
      .then((response) => { if (!controller.signal.aborted) setChoices(response.data.data); })
      .catch((failure) => {
        if (!controller.signal.aborted) setError(errorMessage(failure, 'Unable to find occurrences for this date.'));
      });
    return () => controller.abort();
  }, [date]);

  const searchMembers = useCallback(async (search) => {
    if (search.length < 2) return [];
    const response = await axiosInstance.get('/members', { params: { search, limit: 8 } });
    const data = response.data.data;
    return data.members || data.rows || (Array.isArray(data) ? data : []);
  }, []);

  const submit = async (event) => {
    event.preventDefault();
    const selected = choices?.find((row) => occurrenceKey(row) === occurrence);
    if (!selected || !memberId || !reason.trim() || busy) return;
    setBusy(true); setError('');
    try {
      const response = await axiosInstance.post('/attendance/historical', {
        date, activity_type: selected.activity_type, activity_id: selected.activity_id, session_id: selected.session_id,
        member_id: Number(memberId), reason: reason.trim(),
      });
      onSaved(response.data.data.created ? 'Past attendance recorded.' : 'This member was already recorded for the occurrence.');
    } catch (failure) { setError(errorMessage(failure, 'Attendance could not be recorded.')); }
    finally { setBusy(false); }
  };

  return <ModalDialog open title="Record past attendance" maxWidth={520} onClose={() => { if (!busy) onClose(); }}>
    <form onSubmit={submit} style={{ display: 'grid', gap: 12 }}>
      <label style={{ display: 'grid', gap: 4 }}>Occurrence date
        <input type="date" className="mcc-input" value={date} max={yesterday()} onChange={(event) => setDate(event.target.value)} required disabled={busy} />
      </label>
      <label style={{ display: 'grid', gap: 4 }}>Service or event
        <select className="mcc-input" value={occurrence} onChange={(event) => setOccurrence(event.target.value)} required disabled={!choices?.length || busy}>
          <option value="">{!date ? 'Choose a date first' : !choices ? 'Loading occurrences…' : choices.length ? 'Choose an occurrence' : 'No scheduled occurrences'}</option>
          {(choices || []).map((row) => <option key={occurrenceKey(row)} value={occurrenceKey(row)}>{row.activity_type === 'service' ? 'Service' : 'Event'} · {row.title}{row.time ? ` · ${row.time.slice(0, 5)}` : ''}</option>)}
        </select>
      </label>
      <SearchableMemberPicker searchMembers={searchMembers} ariaLabel="Search for attendee" value={memberId} onChange={setMemberId} disabled={busy} />
      <label style={{ display: 'grid', gap: 4 }}>Reason for recording past attendance
        <textarea className="mcc-input" value={reason} onChange={(event) => setReason(event.target.value)} required maxLength={500} disabled={busy} />
      </label>
      {error && <p role="alert">{error}</p>}
      <button type="submit" className="mcc-btn-primary" disabled={busy || !date || !occurrence || !memberId || !reason.trim()}>{busy ? 'Recording…' : 'Record attendance'}</button>
    </form>
  </ModalDialog>;
}
