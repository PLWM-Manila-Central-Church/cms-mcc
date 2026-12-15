import { useState } from 'react';
import { Link } from 'react-router-dom';
import { PublicCopy } from './websiteContent';
import PublicIcon from './PublicIcon';
import { formatDate } from '../../utils/formatDate';

const INITIAL_EVENT_COUNT = 3;
const timingOrder = { current: 0, upcoming: 1 };
const agendaDateOptions = { month: 'short', day: 'numeric', timeZone: 'UTC' };

function formatEventDate({ start_date: start, end_date: end }) {
  const crossesYear = end && start.slice(0, 4) !== end.slice(0, 4);
  const dateOptions = crossesYear ? { ...agendaDateOptions, year: 'numeric' } : agendaDateOptions;
  const first = formatDate(start, { dateOptions });
  if (!end || end === start) return first;
  if (start.slice(0, 7) === end.slice(0, 7)) return first + '–' + Number(end.slice(8, 10));
  return first + ' – ' + formatDate(end, { dateOptions });
}

function formatTime(value) {
  if (!value) return null;
  const [hour, minute] = value.split(':').map(Number);
  if (!Number.isInteger(hour) || !Number.isInteger(minute)) return null;
  return (hour % 12 || 12) + ':' + String(minute).padStart(2, '0') + (hour < 12 ? ' AM' : ' PM');
}

export function orderPublicEvents(events = []) {
  return events
    .filter((event) => event?.start_date && Object.hasOwn(timingOrder, event.timing))
    .sort((first, second) =>
      timingOrder[first.timing] - timingOrder[second.timing]
      || first.start_date.localeCompare(second.start_date)
      || (first.start_time || '').localeCompare(second.start_time || '')
      || first.id - second.id,
    );
}

function eventStatus(event) {
  if (event.timing !== 'current') return 'Upcoming';
  if (event.end_date && event.end_date !== event.start_date) return 'Ongoing';
  return event.start_time && event.end_time ? 'Happening now' : 'Today';
}

function eventTime(event) {
  const start = formatTime(event.start_time);
  const end = formatTime(event.end_time);
  if (start && end) return start + ' – ' + end;
  if (end) return 'Ends at ' + end;
  return start;
}

export function AgendaTeaser({ event, loading, unavailable, gathering }) {
  if (loading) {
    return <p className="public-home-teaser public-home-teaser-loading" role="status">
      <PublicIcon name="calendar" size={20} />
      Checking the church calendar…
    </p>;
  }
  const hasEvent = event && !unavailable;
  if (!hasEvent && !gathering) return null;
  const isOneDay = hasEvent && (!event.end_date || event.start_date === event.end_date);
  const schedule = hasEvent && [formatEventDate(event), isOneDay && formatTime(event.start_time)].filter(Boolean).join(' · ');

  return (
    <Link to={hasEvent ? '#events' : '#visit'} className="public-home-teaser">
      <PublicIcon name="calendar" size={20} />
      <span className="public-home-teaser-text">
        <span className="public-home-teaser-label">
          {hasEvent ? (event.timing === 'current' ? eventStatus(event) : 'Coming up at MCC') : 'Weekly gatherings'}
        </span>
        <strong>{hasEvent ? event.title : gathering.title}</strong>
        <span className="public-home-teaser-date">{hasEvent ? schedule : gathering.time}</span>
      </span>
      <span aria-hidden="true">→</span>
    </Link>
  );
}

export default function HomeAgenda({ events, loading, unavailable, refreshing, onRetry }) {
  const [expanded, setExpanded] = useState(false);
  function renderEvent(event, featured = false) {
    const time = eventTime(event);
    return (
      <li key={event.id} className={featured ? 'public-agenda-event public-agenda-featured' : 'public-agenda-event'}>
        <div className="public-agenda-date">
          <span>{formatEventDate(event)}</span>
          {!unavailable && <span className="public-agenda-status">{eventStatus(event)}</span>}
        </div>
        <div className="public-agenda-event-body">
          <h3>{event.title}</h3>
          {(event.location || event.category?.name) && <p>{[event.category?.name, event.location].filter(Boolean).join(' · ')}</p>}
          {(time || event.description) && (
            <details>
              <summary aria-label={'Event details for ' + event.title}>Event details</summary>
              {time && <p>{time} Manila time</p>}
              {event.description && <p className="public-agenda-description">{event.description}</p>}
            </details>
          )}
        </div>
      </li>
    );
  }

  return (
    <section id="events" className="public-home-agenda" aria-labelledby="public-agenda-heading" tabIndex={-1}>
      <div className="public-home-section-inner">
        <h2 id="public-agenda-heading"><PublicCopy field="home.copy-8">Events / Announcements</PublicCopy></h2>
        {loading && <p className="public-agenda-feedback" role="status">Loading events…</p>}
        {unavailable && (
          <div className="public-agenda-feedback">
            <p role="status">
              {events.length ? 'The calendar could not refresh. Showing the last available schedule.' : 'The church calendar is temporarily unavailable.'}
            </p>
            <button type="button" className="public-home-secondary-button" onClick={() => onRetry()} disabled={refreshing}>
              {refreshing ? 'Checking…' : 'Try again'}
            </button>
          </div>
        )}
        {!loading && !unavailable && events.length === 0 && (
          <p className="public-agenda-feedback">No events are listed right now. <Link to="#visit">See the weekly gathering times.</Link></p>
        )}
        {events.length > 0 && (
          <ul className="public-agenda-list">
            {events.slice(0, INITIAL_EVENT_COUNT).map((event, index) => renderEvent(event, index === 0))}
          </ul>
        )}
        {events.length > INITIAL_EVENT_COUNT && (
          <>
            <button
              type="button"
              className="public-home-secondary-button public-agenda-more"
              aria-expanded={expanded}
              aria-controls="public-agenda-more-events"
              onClick={() => setExpanded((showAll) => !showAll)}
            >
              {expanded ? 'Show fewer events' : 'Show all events (' + events.length + ')'}
            </button>
            <ul id="public-agenda-more-events" className="public-agenda-list public-agenda-extra" hidden={!expanded}>
              {events.slice(INITIAL_EVENT_COUNT).map((event) => renderEvent(event))}
            </ul>
          </>
        )}
      </div>
    </section>
  );
}
