import { MOTTO, PLWM_LINE } from '../../content';

export default function MottoStrip() {
  return (
    <section className="v2-motto">
      <div className="v2-motto-inner">
        <p className="v2-motto-words">
          {MOTTO.map((word, index) => (
            <span key={word}>
              {word}
              {index < MOTTO.length - 1 && <i aria-hidden="true"> · </i>}
            </span>
          ))}
        </p>
        <p className="v2-motto-line">{PLWM_LINE}</p>
      </div>
    </section>
  );
}
