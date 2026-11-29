import { Link } from 'react-router-dom';
import PublicLayoutV2 from '../PublicLayoutV2';
import { v2Path } from '../base';
import PageHeroV2 from '../blocks/PageHeroV2';
import StatBand from '../blocks/StatBand';
import { MISSION } from '../content';
import { COUNTS } from '../../../../data/missionDirectory';

const NAGA_CHURCH = {
  src: '/album/2010/2010-7-naga-church-inauguration-1200.webp',
  alt: 'Church inauguration in Naga',
  width: 800,
  height: 532,
};

const STATS = [
  { value: String(COUNTS.churches), label: 'PLWM Churches' },
  { value: String(COUNTS.branches), label: 'Mission Branches' },
  { value: '3', label: 'Major Island Groups' },
];

const REGIONS = [
  ['Manila Region', 'Metro Manila, Calabarzon, Cavite, Batangas'],
  ['Visayas', 'Cebu, Iloilo, Leyte, Samar, Bohol'],
  ['Mindanao', 'CDO, Davao, Cotabato, Sultan Kudarat'],
  ['Palawan & Islands', 'Palawan, Masbate, Catanduanes, Basilan'],
];

export default function WorldMissionV2() {
  return (
    <PublicLayoutV2>
      <PageHeroV2
        title="World Mission"
        deck="Spreading the Gospel across every island of the Philippines and beyond"
        media={NAGA_CHURCH}
        tone="navy"
        action={
          <Link className="v2-btn v2-btn--photo" to={v2Path('/world-mission/status')}>
            View the mission directory
          </Link>
        }
      >
        <p className="v2-lead">{MISSION.paragraph}</p>
        <StatBand stats={STATS} />
      </PageHeroV2>

      <section className="v2-section v2-mission-regions">
        <div className="v2-wrap">
          <ul className="v2-regions" aria-label="Mission regions">
            {REGIONS.map(([name, places]) => (
              <li key={name}>
                <span className="v2-region-name">{name}</span>
                <span className="v2-region-places">{places}</span>
              </li>
            ))}
          </ul>
          <blockquote className="v2-quote-card">
            <p>{MISSION.quote}</p>
            <cite>— {MISSION.psalmRef}</cite>
          </blockquote>
          <p className="v2-mission-vision">{MISSION.vision}</p>
        </div>
      </section>
    </PublicLayoutV2>
  );
}
