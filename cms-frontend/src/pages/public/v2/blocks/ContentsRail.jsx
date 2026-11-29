import { useEffect, useRef } from 'react';

export default function ContentsRail({ items = [], activeId, label = 'On this page' }) {
  const disclosure = useRef(null);

  useEffect(() => {
    const query = window.matchMedia?.('(max-width: 820px)');
    if (!query) return undefined;
    const sync = () => {
      if (disclosure.current) disclosure.current.open = !query.matches;
    };
    sync();
    query.addEventListener('change', sync);
    return () => query.removeEventListener('change', sync);
  }, []);

  function visit(id) {
    if (window.matchMedia?.('(max-width: 820px)').matches) {
      disclosure.current.open = false;
    }
    document.getElementById(id)?.focus({ preventScroll: true });
  }

  return (
    <details className="v2-contents" ref={disclosure} open>
      <summary>{label}</summary>
      <nav aria-label={label}>
        {items.map((item) => (
          <a
            key={item.id}
            href={`#${item.id}`}
            onClick={() => visit(item.id)}
            className="v2-contents-link"
            aria-current={activeId === item.id ? 'location' : undefined}
          >
            {item.label}
          </a>
        ))}
      </nav>
    </details>
  );
}
