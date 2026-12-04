import { useCallback, useEffect, useMemo, useState } from 'react';
import axiosInstance from '../../api/axiosInstance';
import SearchableMemberPicker from '../../components/common/SearchableMemberPicker';

const manilaToday = () => new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Manila' });
const dayLabel = (day, index) => `Day ${index + 1} · ${new Date(`${day.date}T00:00:00Z`).toLocaleDateString('en-PH', { month: 'short', day: 'numeric', timeZone: 'UTC' })}`;

export default function SeminarAttendancePanel({ eventId, onSetup, onCheckedIn }) {
  const [open, setOpen] = useState(false);
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);
  const [dayId, setDayId] = useState('');
  const [participant, setParticipant] = useState('');
  const [name, setName] = useState('');
  const [key, setKey] = useState('');
  const [reason, setReason] = useState('');
  const [filter, setFilter] = useState('');
  const [showAll, setShowAll] = useState(false);
  const path = `/attendance/seminars/${eventId}`;
  const load = useCallback(async (signal) => {
    try {
      const response = await axiosInstance.get(path, { signal });
      if (!signal?.aborted) setData(response.data.data);
    } catch (failure) {
      if (!signal?.aborted) setError(failure.response?.data?.error?.message || failure.response?.data?.message || 'Seminar attendance could not be loaded.');
    }
  }, [path]);
  useEffect(() => {
    if (!open) return undefined;
    const controller = new AbortController();
    setData(null); setError(''); setNotice(''); setDayId(''); setParticipant(''); setReason('');
    load(controller.signal);
    return () => controller.abort();
  }, [open, load]);

  const action = async (operation) => {
    setBusy(true); setError(''); setNotice('');
    try { await operation(); }
    catch (failure) { setError(failure.response?.data?.error?.message || failure.response?.data?.message || 'The action could not be completed.'); }
    finally { setBusy(false); }
  };

  const saveParticipant = (event) => {
    event.preventDefault();
    const requestKey = key || crypto.randomUUID();
    setKey(requestKey);
    action(async () => {
      const response = await axiosInstance.post(`${path}/participants`, { full_name: name.trim(), request_key: requestKey });
      await load();
      setParticipant(String(response.data.data.id));
      setName(''); setKey('');
      setNotice('Newcomer added.');
    });
  };
  const saveCheckIn = (event) => {
    event.preventDefault();
    action(async () => {
      const response = await axiosInstance.put(`${path}/days/${dayId}/participants/${participant}`, { reason });
      await load();
      setReason('');
      setNotice(response.data.data.already_recorded ? 'Attendance was already recorded for this day.' : 'Newcomer checked in.');
      onCheckedIn?.(day.session_id);
    });
  };
  const day = data?.days?.find((item) => String(item.id) === dayId);
  const past = Boolean(day?.date && day.date < manilaToday());
  const candidates = useMemo(() => (data?.participants || []).map((person) => ({ id: person.id, first_name: person.full_name })), [data]);
  const filtered = (data?.participants || []).filter((person) => person.full_name.toLocaleLowerCase().includes(filter.trim().toLocaleLowerCase()));

  return <section className="qr-workspace-card" aria-label="Five-day Bible Seminar attendance">
    <button type="button" className="mcc-btn-secondary" aria-expanded={open} onClick={() => setOpen((value) => !value)}>Five-day seminar attendance</button>
    {open && <div style={{ display: 'grid', gap: 12, marginTop: 12 }}>
      {error && <p className="qr-inline-error" role="alert">{error}</p>}
      {notice && <p className="qr-success-box" role="status">{notice}</p>}
      {!data && !error && <p role="status">Loading seminar attendance…</p>}
      {data && !data.configured && <div>
        <p>Seminar days have not been created for {data.event_title}.</p>
        {data.can_record && <button type="button" className="mcc-btn-primary" disabled={busy} onClick={() => action(async () => {
          const response = await axiosInstance.post(`${path}/days`);
          setData(response.data.data);
          setNotice('Five dated seminar sessions are ready.');
          onSetup?.();
        })}>Create five seminar sessions</button>}
      </div>}
      {data?.configured && <>
        <h2 style={{ margin: 0 }}>{data.event_title} · Newcomers</h2>
        <p style={{ margin: 0 }}>{data.unique_attendees} unique attendees · {data.completed} attended all five days</p>
        <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'flex', flexWrap: 'wrap', gap: '6px 14px' }}>
          {data.days.map((item, index) => <li key={item.id}><strong>{dayLabel(item, index)}</strong> · {item.attended} checked in{item.finalized ? ' · finalized' : ' · open for review'}</li>)}
        </ul>
        {data.can_record && <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'start', gap: 12 }}>
          <form onSubmit={saveParticipant} style={{ display: 'grid', flex: '1 1 240px', gap: 8 }}>
            <label className="qr-form-field">Newcomer’s full name
              <input required maxLength={150} value={name} onChange={(event) => { setName(event.target.value); setKey(''); }} disabled={busy} />
            </label>
            <button type="submit" className="mcc-btn-secondary" disabled={busy || !name.trim()}>Add newcomer</button>
          </form>
          <form onSubmit={saveCheckIn} style={{ display: 'grid', flex: '1 1 260px', gap: 8 }}>
            <label className="qr-form-field">Seminar day
              <select required value={dayId} onChange={(event) => { setDayId(event.target.value); setReason(''); }} disabled={busy}>
                <option value="">Choose a day</option>
                {data.days.map((item, index) => <option key={item.id} value={item.id} disabled={item.status === 'cancelled' || item.date > manilaToday() || (item.date === manilaToday() && item.status !== 'open')}>{dayLabel(item, index)}</option>)}
              </select>
            </label>
            <SearchableMemberPicker members={candidates} ariaLabel="Search for newcomer" placeholder="Search for newcomer…" value={participant} onChange={setParticipant} disabled={busy} />
            {past && <label className="qr-form-field">Reason for recording a past day
              <textarea required maxLength={500} value={reason} onChange={(event) => setReason(event.target.value)} disabled={busy} />
            </label>}
            <button type="submit" className="mcc-btn-primary" disabled={busy || !dayId || !participant || (past && !reason.trim())}>Check in newcomer</button>
          </form>
        </div>}
        <label className="qr-form-field">Filter newcomer roster
          <input type="search" value={filter} onChange={(event) => { setFilter(event.target.value); setShowAll(false); }} />
        </label>
        <div className="mcc-table-scroll"><table className="mcc-table">
          <thead><tr><th>Newcomer</th>{data.days.map((item, index) => <th key={item.id}>Day {index + 1}</th>)}</tr></thead>
          <tbody>{(showAll ? filtered : filtered.slice(0, 15)).map((person) => <tr key={person.id}>
            <th scope="row">{person.full_name}</th>
            {person.days.map((item) => <td key={item.id}>{item.present ? 'Present' : item.finalized ? 'Absent' : '—'}</td>)}
          </tr>)}</tbody>
        </table></div>
        {!filtered.length && <p>No newcomers match this view.</p>}
        {filtered.length > 15 && <button type="button" className="mcc-btn-secondary" onClick={() => setShowAll((value) => !value)}>{showAll ? 'Show first 15' : 'Show all newcomers'}</button>}
      </>}
    </div>}
  </section>;
}
