import { useLocation, useNavigate } from 'react-router-dom';
import { useReducedMotion } from '../../motion';

export default function YearMinimap({ years, activeYear, hasCollections }) {
  const { hash } = useLocation();
  const navigate = useNavigate();
  const reduced = useReducedMotion();

  function jump(event) {
    const year = event.target.value;
    const targetHash = `#year-${year}`;
    if (hash === targetHash) {
      document.getElementById(`year-${year}`)?.scrollIntoView?.({
        behavior: reduced ? 'instant' : 'smooth',
        block: 'center',
      });
    } else {
      navigate(targetHash);
    }
  }

  return (
    <nav className="v2-yearbar" aria-label="Album navigation">
      <div className="v2-wrap v2-yearbar-inner">
        <label className="v2-year-select">
          <span>Jump to year</span>
          <select
            value={activeYear ?? ''}
            onChange={jump}
            aria-label="Jump to year"
          >
            <option value="" disabled>Choose a year</option>
            {years.map((year) => <option key={year} value={year}>{year}</option>)}
          </select>
        </label>
        {hasCollections && <a href="#other-collections">Other collections</a>}
      </div>
    </nav>
  );
}
