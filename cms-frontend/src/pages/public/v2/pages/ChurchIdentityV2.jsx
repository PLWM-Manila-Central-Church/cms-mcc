import PublicLayoutV2 from '../PublicLayoutV2';
import { v2Path } from '../base';
import PageHeroV2 from '../blocks/PageHeroV2';
import Prose from '../blocks/Prose';

const MARKS = [
  ['Life', 'The Gospel of Jesus Christ — the Word that gives eternal life'],
  ['Word', "The Bible — God's complete and infallible revelation to mankind"],
  ['Mission', 'The calling to go and declare the works of the LORD to all nations'],
];

export default function ChurchIdentityV2() {
  return (
    <PublicLayoutV2>
      <PageHeroV2
        title="Church Identity"
        deck="The identity and symbol of Manila Central Church — Philippine Life Word Mission"
        breadcrumbs={[
          { label: 'Home', href: v2Path('/') },
          { label: 'About', href: v2Path('/introduction') },
          { label: 'Church Identity' },
        ]}
      />

      <section className="v2-section">
        <div className="v2-wrap v2-ci">
          <div className="v2-ci-marks-preview">
            <figure>
              <img src="/v2/mcc-blue.png" width="640" height="72" alt="Manila Central Church blue wordmark" />
            </figure>
            <figure className="v2-dark">
              <img src="/v2/mcc-white.png" width="640" height="71" alt="Manila Central Church white wordmark" />
            </figure>
          </div>

          <Prose>
            <h2>Philippine Life Word Mission</h2>
            <p>
              The name “Life Word Mission” comes from the core mission of the organization: to bring
              the <strong>Word of Life</strong> — the Gospel of Jesus Christ — to all people across
              the Philippines and the world.
            </p>
            <p>
              Manila Central Church serves as the anchor and mother church of PLWM in the
              Philippines, coordinating missions, training evangelists, and supporting the planting
              of churches across every region.
            </p>
          </Prose>

          <ul className="v2-ci-marks">
            {MARKS.map(([title, desc]) => (
              <li key={title}>
                <span className="v2-ci-mark">{title}</span>
                <span className="v2-ci-desc">{desc}</span>
              </li>
            ))}
          </ul>

          <blockquote className="v2-verse">
            <p>“Declare his glory among the nations, his marvelous works among all the peoples.”</p>
            <cite>— Psalm 96:3</cite>
          </blockquote>
        </div>
      </section>
    </PublicLayoutV2>
  );
}
