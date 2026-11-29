import { Link } from 'react-router-dom';
import { MEMBER_CTA } from '../../content';

export default function MemberCta() {
  return (
    <section className="v2-cta v2-dark" aria-labelledby="v2-cta-heading">
      <div className="v2-wrap v2-cta-inner">
        <h2 id="v2-cta-heading">{MEMBER_CTA.title}</h2>

        <ul className="v2-cta-bullets">
          {MEMBER_CTA.bullets.map((bullet) => (
            <li key={bullet}>{bullet}</li>
          ))}
        </ul>

        <p className="v2-cta-blurb">{MEMBER_CTA.blurb}</p>

        <Link className="v2-btn v2-btn--gold" to={MEMBER_CTA.href}>
          {MEMBER_CTA.cta}
        </Link>
      </div>
    </section>
  );
}
