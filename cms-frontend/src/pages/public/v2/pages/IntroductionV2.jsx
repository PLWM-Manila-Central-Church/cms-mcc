import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import PublicLayoutV2 from '../PublicLayoutV2';
import { v2Path } from '../base';
import PageHeroV2 from '../blocks/PageHeroV2';
import { CONTACT, PASTORS } from '../content';
import { ALBUMS } from '../data';
import { fetchPublicStats } from '../publicStats';

const COMMITMENTS = [
  {
    title: 'Prove the existence of God',
    body: 'You can meet the living God who created the heavens and the earth, governs the history of mankind, loves humanity, solidifies the foundation of righteousness, and judges the world with righteousness and holiness.',
  },
  {
    title: 'Testify to the truthfulness of the Bible',
    body: "The Bible is written by the inspiration of God that contains the amazing grace of the living God, the destiny of mankind and the gospel of Jesus Christ. The beginning and the end of human history is written in the Bible. The Bible is not a mere religious book but God's history.",
  },
  {
    title: 'Preach the Gospel of Jesus Christ',
    body: 'Through Jesus Christ, a good gospel news of redemption is delivered to the people who are suffering from sins. Moreover, we help them to live a new life with the hope of heaven that has been attained from salvation.',
  },
];

export default function IntroductionV2() {
  const [cellGroups, setCellGroups] = useState(null);

  useEffect(() => {
    const controller = new AbortController();
    fetchPublicStats(controller.signal)
      .then(({ cellGroups: count }) => {
        if (!controller.signal.aborted && Number.isInteger(count) && count >= 0) setCellGroups(count);
      })
      .catch(() => {});
    return () => controller.abort();
  }, []);

  return (
    <PublicLayoutV2>
      <PageHeroV2
        title="About Manila Central Church"
        deck="The mother church of Philippine Life Word Mission (PLWM)"
        media={ALBUMS[0].photos[0]}
      >
        <p className="v2-lead">
          From Manila, the church coordinates missions, trains evangelists, and supports church
          planting across the Philippines.
        </p>
      </PageHeroV2>

      <section className="v2-section">
        <div className="v2-wrap v2-split">
          <div>
            <h2>Three Core Commitments</h2>

            <ul className="v2-commitments">
              {COMMITMENTS.map((item) => (
                <li key={item.title}>
                  <h3>{item.title}</h3>
                  <p>{item.body}</p>
                </li>
              ))}
            </ul>
          </div>

          <aside className="v2-facts">
            <h2>Church information</h2>
            <address>{CONTACT.address}</address>
            <a className="v2-text-link" href={`tel:${CONTACT.tel}`}>{CONTACT.phone}</a>
            {cellGroups !== null && (
              <p><strong>{cellGroups}</strong> active cellgroups across Metro Manila</p>
            )}
            <ul className="v2-pastor-list">
              {PASTORS.map(({ name, role, phone }) => (
                <li key={name}>
                  <strong>{name}</strong>
                  <span>{role}</span>
                  <a href={`tel:${phone.replaceAll('-', '')}`}>{phone}</a>
                </li>
              ))}
            </ul>

            <div className="v2-facts-links">
              <Link className="v2-btn v2-btn--primary" to={v2Path('/introduction/beliefs')}>
                What We Believe
              </Link>
              <Link className="v2-btn v2-btn--outline" to={v2Path('/introduction/ci')}>
                Church Identity
              </Link>
            </div>
          </aside>
        </div>
      </section>
    </PublicLayoutV2>
  );
}
