import { formatEventDate, formatEventTime } from '../events';

export default function EventRail({ events, expanded }) {
  return (
    <ul className="v2-event-list" id="v2-event-list" aria-live="polite">
      {events.map((event) => {
        const date = formatEventDate(event);
        const time = formatEventTime(event);

        return (
          <li key={event.id ?? `${event.title}-${event.start_date}`} className="v2-event">
            <span className="v2-event-date">{date}</span>
            <div>
              <h3>{event.title}</h3>
              {(time || event.location) && (
                <p className="v2-event-meta">{[time, event.location].filter(Boolean).join(' · ')}</p>
              )}
              {expanded && event.description && <p className="v2-event-meta">{event.description}</p>}
            </div>
          </li>
        );
      })}
    </ul>
  );
}
