import { Link } from 'react-router-dom';
import { MISSION } from '../../content';
import { v2Path } from '../../base';

export default function MissionSection() {
  return (
    <section className="v2-story-copy" aria-labelledby="v2-story-heading">
      <h2 id="v2-story-heading">A church rooted in mission</h2>
      <p>
        Manila Central Church is the mother church of Philippine Life Word Mission, with churches
        and mission branches across the Philippines.
      </p>
      <blockquote className="v2-verse">
        <p>{MISSION.quote}</p>
        <cite>{MISSION.psalmRef}</cite>
      </blockquote>
      <Link className="v2-text-link" to={v2Path('/introduction')}>About our church</Link>
    </section>
  );
}
