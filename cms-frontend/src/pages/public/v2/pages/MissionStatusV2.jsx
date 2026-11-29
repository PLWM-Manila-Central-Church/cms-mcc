import PublicLayoutV2 from '../PublicLayoutV2';
import { v2Path } from '../base';
import PageHeroV2 from '../blocks/PageHeroV2';
import DirectoryList from '../blocks/DirectoryList';
import { CHURCHES, MISSION_BRANCHES } from '../../../../data/missionDirectory';

const GROUPS = [
  { id: 'churches', label: 'Churches', unit: 'churches', rows: CHURCHES },
  { id: 'branches', label: 'Mission Branches', unit: 'branches', rows: MISSION_BRANCHES },
];

export default function MissionStatusV2() {
  return (
    <PublicLayoutV2>
      <PageHeroV2
        title="Mission Directory"
        deck="PLWM Churches and Mission Branches across the Philippines — 2026"
        breadcrumbs={[
          { label: 'Home', href: v2Path('/') },
          { label: 'World Mission', href: v2Path('/world-mission') },
          { label: 'Mission Directory' },
        ]}
      />

      <section className="v2-section v2-directory-section" aria-label="Churches and mission branches">
        <div className="v2-wrap">
          <DirectoryList groups={GROUPS} />
        </div>
      </section>
    </PublicLayoutV2>
  );
}
