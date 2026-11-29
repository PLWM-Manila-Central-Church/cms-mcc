import { useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { useReducedMotion } from '../../motion';
import { v2Path } from '../../base';

export default function HeroSection() {
  const hero = useRef(null);
  const reduced = useReducedMotion();

  useEffect(() => {
    const scene = hero.current;
    const desktop = window.matchMedia?.('(min-width: 900px) and (min-height: 640px)');
    if (reduced || !desktop) return undefined;

    let frame = 0;
    const update = () => {
      frame = 0;
      const progress = desktop.matches ? Math.min(1, Math.max(0, window.scrollY / 210)) : 0;
      scene.style.setProperty('--v2-arrival-drift', `${progress * 24}px`);
      scene.style.setProperty('--v2-arrival-reveal', `${progress * 100}%`);
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };

    update();
    window.addEventListener('scroll', schedule, { passive: true });
    desktop.addEventListener('change', schedule);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('scroll', schedule);
      desktop.removeEventListener('change', schedule);
      scene.style.removeProperty('--v2-arrival-drift');
      scene.style.removeProperty('--v2-arrival-reveal');
    };
  }, [reduced]);

  return (
    <section className="v2-arrival v2-dark" ref={hero}>
      <picture className="v2-arrival-wide">
        <source media="(max-width: 760px)" srcSet="/v2/church-exterior-800.webp" />
        <img
          src="/mcc.jpg"
          alt="The Manila Central Church building"
          width="2048"
          height="1518"
          fetchPriority="high"
        />
      </picture>
      <div className="v2-arrival-detail" aria-hidden="true" />

      <div className="v2-wrap v2-home-wide v2-arrival-inner">
        <div className="v2-arrival-copy">
          <p className="v2-arrival-mission">Philippine Life Word Mission</p>
          <h1>Manila Central Church</h1>
          <p className="v2-arrival-deck">Join us in Parañaque for sermons, fellowship, and retreats.</p>
          <Link className="v2-btn v2-arrival-action" to={v2Path('/bible-seminar')}>
            Explore Bible Seminar
          </Link>
        </div>
      </div>
    </section>
  );
}
