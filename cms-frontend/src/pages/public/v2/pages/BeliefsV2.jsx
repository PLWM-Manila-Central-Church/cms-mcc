import PublicLayoutV2 from '../PublicLayoutV2';
import { v2Path } from '../base';
import PageHeroV2 from '../blocks/PageHeroV2';
import ContentsRail from '../blocks/ContentsRail';
import { BELIEFS } from '../../../../data/beliefs';

const beliefs = BELIEFS.map((belief) => ({
  ...belief,
  id: belief.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, ''),
}));

const contents = beliefs.map(({ id, title }) => ({ id, label: title }));

export default function BeliefsV2() {
  return (
    <PublicLayoutV2>
      <PageHeroV2
        title="What We Believe"
        deck="The faith Manila Central Church confesses"
        breadcrumbs={[
          { label: 'Home', href: v2Path('/') },
          { label: 'About', href: v2Path('/introduction') },
          { label: 'What We Believe' },
        ]}
      />
      <div className="v2-section">
        <div className="v2-wrap v2-with-rail">
          <ContentsRail items={contents} />
          <div className="v2-prose">
            {beliefs.map(({ title, id, items }) => (
              <section key={id} id={id} tabIndex={-1} data-belief className="v2-belief">
                <h2>{title}</h2>
                <ul className="v2-belief-points">
                  {items.map((point) => <li key={point}>{point}</li>)}
                </ul>
              </section>
            ))}
          </div>
        </div>
      </div>
    </PublicLayoutV2>
  );
}
