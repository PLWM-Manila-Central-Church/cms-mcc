export default function VerseSessionList({ items = [] }) {
  return (
    <ol className="v2-vsessions">
      {items.map((item) => (
        <li key={item.n} className="v2-vsession" aria-label={`Session ${item.n}`}>
          <span className="v2-vsession-n" aria-hidden="true">
            {item.n}
          </span>
          <span className="v2-vsession-body">
            <span className="v2-vsession-title">{item.title}</span>
            {item.verse && <span className="v2-vsession-verse">{item.verse}</span>}
            {item.body && <span className="v2-vsession-text">{item.body}</span>}
          </span>
        </li>
      ))}
    </ol>
  );
}
