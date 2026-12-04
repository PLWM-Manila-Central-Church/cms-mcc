import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import axiosInstance from '../../api/axiosInstance';
import { apiErrorMessage } from '../../utils/apiErrorMessage';

export default function MyEventAssignments({ portal = false, onEventClick, hideWhenEmpty = false }) {
  const [state, setState] = useState({ rows: [], pending: true, error: '' });
  useEffect(() => {
    let active = true;
    axiosInstance.get('/events/my-assignments').then((response) => {
      if (active) setState({ rows: response.data?.data || [], pending: false, error: '' });
    }).catch((error) => {
      if (active) setState({ rows: [], pending: false, error: apiErrorMessage(error, 'Could not load your event assignments.') });
    });
    return () => { active = false; };
  }, []);
  if (hideWhenEmpty && !state.error && !state.rows.length) return null;

  return (
    <section id="my-event-assignments" aria-labelledby="my-event-assignments-title" style={{ background: 'var(--mcc-surface, #fff)', border: '1px solid var(--mcc-border, #e2e8f0)', borderRadius: 12, padding: 16, marginBottom: 14 }}>
      <h2 id="my-event-assignments-title" style={{ marginTop: 0, fontSize: '1.05rem' }}>My event assignments</h2>
      {state.pending && <p role="status">Loading assignments…</p>}
      {state.error && <p role="alert">{state.error}</p>}
      {!state.pending && !state.error && state.rows.length === 0 && <p>You have no event assignments.</p>}
      <ul style={{ margin: 0, paddingInlineStart: 20 }}>
        {state.rows.map(({ event, duties }) => (
          <li key={event.id} style={{ marginBottom: 8, overflowWrap: 'anywhere' }}>
            {portal
              ? (onEventClick ? <button type="button" className="mcc-btn-secondary" onClick={() => onEventClick(event)}>{event.title}</button> : <strong>{event.title}</strong>)
              : <Link to={`/events/${event.id}`}>{event.title}</Link>}
            <div>{event.start_date} · {duties.join(' · ')}</div>
            {portal && !onEventClick && event.location && <div>{event.location}</div>}
          </li>
        ))}
      </ul>
    </section>
  );
}
