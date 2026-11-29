import { useEffect, useState } from 'react';
import EventRail from '../EventRail';
import { dedupeEvents } from '../../events';
import { SERVICES } from '../../content';
import { fetchPublicStats } from '../../publicStats';

const RECURRING = SERVICES.map((service) => service.title);
const PREVIEW_LIMIT = 3;

export default function EventsSection() {
  const [events, setEvents] = useState(null);
  const [unavailable, setUnavailable] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [request, setRequest] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    fetchPublicStats(controller.signal)
      .then(({ upcomingEvents }) => {
        if (!Array.isArray(upcomingEvents)) throw new Error('Events are unavailable');
        if (!controller.signal.aborted) setEvents(dedupeEvents(upcomingEvents, RECURRING));
      })
      .catch(() => {
        if (!controller.signal.aborted) setUnavailable(true);
      });
    return () => controller.abort();
  }, [request]);

  function retry() {
    setUnavailable(false);
    setEvents(null);
    setRequest((previous) => previous + 1);
  }

  return (
    <section className="v2-events" aria-labelledby="v2-events-heading">
      <div>
        <h2 id="v2-events-heading">Upcoming events</h2>
        <div>
          {unavailable ? (
            <div className="v2-empty">
              <p role="status">Upcoming events are temporarily unavailable.</p>
              <button type="button" className="v2-text-link" onClick={retry}>Try again</button>
            </div>
          ) : events === null ? (
            <p className="v2-empty" role="status">Loading events…</p>
          ) : events.length === 0 ? (
            <p className="v2-empty" role="status">No upcoming events to show.</p>
          ) : (
            <>
              <EventRail events={expanded ? events : events.slice(0, PREVIEW_LIMIT)} expanded={expanded} />
              {events.length > PREVIEW_LIMIT && (
                <button
                  type="button"
                  className="v2-text-link v2-event-more"
                  aria-expanded={expanded}
                  aria-controls="v2-event-list"
                  onClick={() => setExpanded((open) => !open)}
                >
                  {expanded ? 'Show fewer events' : 'Show all events'}
                </button>
              )}
            </>
          )}
        </div>
      </div>
    </section>
  );
}
