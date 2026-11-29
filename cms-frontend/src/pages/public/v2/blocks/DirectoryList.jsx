import { useId, useRef, useState } from 'react';

const PREVIEW_LIMIT = 12;

const normalize = (value) => value.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase();

export default function DirectoryList({ groups = [] }) {
  const baseId = useId();
  const tabs = useRef([]);
  const [active, setActive] = useState(0);
  const [query, setQuery] = useState('');
  const [expanded, setExpanded] = useState(false);
  const group = groups[active];
  if (!group) return null;

  const term = normalize(query.trim());
  const matching = group.rows.filter((name) => normalize(name).includes(term));
  const visible = expanded ? matching : matching.slice(0, PREVIEW_LIMIT);

  function select(index) {
    if (index === active) return;
    setActive(index);
    setQuery('');
    setExpanded(false);
  }

  function handleKeys(event) {
    let next;
    if (event.key === 'ArrowRight') next = (active + 1) % groups.length;
    if (event.key === 'ArrowLeft') next = (active - 1 + groups.length) % groups.length;
    if (event.key === 'Home') next = 0;
    if (event.key === 'End') next = groups.length - 1;
    if (next === undefined) return;
    event.preventDefault();
    select(next);
    tabs.current[next]?.focus();
  }

  return (
    <div className="v2-directory">
      <div className="v2-directory-tabs" role="tablist" aria-label="Church directory" onKeyDown={handleKeys}>
        {groups.map((item, index) => (
          <button
            key={item.id}
            ref={(element) => { tabs.current[index] = element; }}
            type="button"
            role="tab"
            id={`${baseId}-tab-${item.id}`}
            aria-selected={index === active}
            aria-controls={`${baseId}-panel-${item.id}`}
            tabIndex={index === active ? 0 : -1}
            onClick={() => select(index)}
          >
            {item.label}
            <span className="v2-directory-tab-count" aria-hidden="true">{item.rows.length}</span>
          </button>
        ))}
      </div>

      {groups.map((item, index) => (
        <section
          key={item.id}
          role="tabpanel"
          id={`${baseId}-panel-${item.id}`}
          aria-labelledby={`${baseId}-tab-${item.id}`}
          hidden={index !== active}
          className="v2-directory-panel"
        >
          {index === active && (
            <>
              <label className="v2-directory-search">
                <span>{item.id === 'branches' ? 'Find a mission branch' : 'Find a church'}</span>
                <input
                  type="search"
                  placeholder="Search by name"
                  value={query}
                  onChange={(event) => {
                    setQuery(event.target.value);
                    setExpanded(false);
                  }}
                />
              </label>
              <p className="v2-directory-count" aria-live="polite">
                {term ? `${matching.length} of ${item.rows.length}` : item.rows.length} {item.unit}
              </p>
              {matching.length === 0 ? (
                <p className="v2-empty">No names match your search.</p>
              ) : (
                <ul className="v2-directory-rows" id={`${baseId}-results-${item.id}`}>
                  {visible.map((name) => <li key={name}>{name}</li>)}
                </ul>
              )}
              {matching.length > PREVIEW_LIMIT && (
                <button
                  type="button"
                  className="v2-btn v2-btn--outline"
                  aria-controls={`${baseId}-results-${item.id}`}
                  aria-expanded={expanded}
                  onClick={() => setExpanded((open) => !open)}
                >
                  {expanded ? 'Show fewer' : `Show all ${matching.length}`}
                </button>
              )}
            </>
          )}
        </section>
      ))}
    </div>
  );
}
