import { Link } from 'react-router-dom';

export default function IndexRow({ title, desc, href, icon, meta }) {
  return (
    <Link className="v2-index-row" to={href}>
      <span className="v2-index-body">
        <span className="v2-index-title">{title}</span>
        {desc && <span className="v2-index-desc">{desc}</span>}
      </span>
      {meta && <span className="v2-index-meta">{meta}</span>}
      <span className="v2-index-arrow" aria-hidden="true">
        →
      </span>
    </Link>
  );
}
