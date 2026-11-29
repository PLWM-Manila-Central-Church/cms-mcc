import { Link } from 'react-router-dom';
import StickyChapter from '../StickyChapter';
import { SEMINAR } from '../../content';

export default function SeminarSection() {
  return (
    <StickyChapter
      id="seminar"
      media={{
        src: '/bible.webp',
        alt: 'Open Bible',
        width: 1920,
        height: 1280,
      }}
      caption={
        <>
          <span className="v2-caption-quote">Five sessions, one Gospel</span>
          <span className="v2-caption-ref">Bible Seminar</span>
        </>
      }
      tone="dark"
    >
      <h2>{SEMINAR.title}</h2>
      <p className="v2-chapter-lead">{SEMINAR.intro}</p>

      <ol className="v2-sessions">
        {SEMINAR.topics.map((topic) => (
          <li key={topic.n} aria-label={`Session ${topic.n}`} className="v2-session">
            <span className="v2-session-n" aria-hidden="true">
              {topic.n}
            </span>
            <span>{topic.title}</span>
          </li>
        ))}
      </ol>

      <ul className="v2-proofs">
        {SEMINAR.proofs.map((proof) => (
          <li key={proof.title}>
            <span className="v2-proof-title">{proof.title}</span>
            <span className="v2-proof-desc">{proof.desc}</span>
          </li>
        ))}
      </ul>

      <Link className="v2-btn v2-btn--primary v2-btn--inline" to={SEMINAR.href}>
        {SEMINAR.cta}
      </Link>
    </StickyChapter>
  );
}
