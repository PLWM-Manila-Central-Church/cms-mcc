import { Link } from 'react-router-dom';
import PublicLayoutV2 from '../PublicLayoutV2';
import { v2Path } from '../base';
import PageHeroV2 from '../blocks/PageHeroV2';
import VerseSessionList from '../blocks/VerseSessionList';

const TOPICS = [
  {
    n: 1,
    title: 'God Who Created the Heavens and the Earth Is Alive',
    verse: 'Genesis 1:1',
    body: 'You can meet the living God who created the heavens and the earth, governs the history of mankind, loves humanity, and judges the world with righteousness and holiness.',
  },
  {
    n: 2,
    title: 'Creation and Historical Events in the Bible',
    verse: 'Isaiah 46:9',
    body: 'Only the Almighty One who dwells in the eternal realm can declare the great events of human history exactly as they are. The Bible proves God authored history.',
  },
  {
    n: 3,
    title: "What Is God's Purpose in Choosing Israel?",
    verse: 'Isaiah 43:10',
    body: "As God's chosen people, Israel was set apart to testify about Him — a nation with a miraculous history of rise and fall, a witness to the living God even today.",
  },
  {
    n: 4,
    title: 'Our History and the Future Through the Bible',
    verse: 'Matthew 24:3',
    body: 'God predetermined the timeline of history. Once His plans are fulfilled, history will come to an end. Jesus Christ will return, marking the conclusion of the age of salvation.',
  },
  {
    n: 5,
    title: "What Is the End of Human History and God's Kingdom?",
    verse: 'Revelation 20:4',
    body: 'The Bible reveals the end of human history and the eternal kingdom prepared by God for those who receive salvation through Jesus Christ.',
  },
];

const PROOFS = [
  ['Prove the existence of God', 'Meet the living God who created the heavens and earth.'],
  ["Testify to the Bible's truth", "The Bible is not mere religion — it is God's history."],
  ['Preach the Gospel of Jesus Christ', 'The good news of redemption delivered to all people.'],
];

export default function BibleSeminarV2() {
  return (
    <PublicLayoutV2>
      <PageHeroV2
        title="Bible Seminar"
        deck="Are you looking for answers about life and eternal life?"
        media={{ src: '/bible.webp', alt: 'An open Bible', width: 1920, height: 1280 }}
        action={
          <div className="v2-seminar-actions">
            <Link className="v2-btn v2-btn--primary" to={v2Path('/watch#grand-bible-seminar-2026')}>
              Watch the 2026 Grand Bible Seminar
            </Link>
            <Link className="v2-btn v2-btn--outline" to={v2Path('/bible-seminar/adults')}>
              Watch the adult sessions
            </Link>
          </div>
        }
      >
        <p className="v2-lead">
          A Bible Seminar is a seminar that shares the gospel message — primarily composed of
          five sermons that summarize and explain how the Bible is true and how God saved us
          from sin through Jesus Christ.
        </p>
      </PageHeroV2>

      <section className="v2-section">
        <div className="v2-wrap v2-seminar-content">
          <div>
            <h2>The five seminar topics</h2>
            <p className="v2-lead">
              The seminar covers history in the Bible and world history, wisdom in the Bible and
              modern science, prophecies in the Bible and their relevance to the present and future.
            </p>
            <VerseSessionList items={TOPICS} />
          </div>

          <aside>
            <div className="v2-problem-card">
              <p className="v2-problem-title">“The greatest problem in life”</p>
              <p className="v2-problem-body">
                Throughout a person's life, there are countless things to learn and accomplish.
                However, among them, there are a few absolute issues that must be understood and
                resolved — questions about God, the Bible, and eternal life.
              </p>
              <p className="v2-problem-verse">
                “But God said to him, ‘Fool! This night your soul will be required of you; then whose
                will those things be which you have provided?’ So is he who lays up treasure for
                himself, and is not rich toward God.”
              </p>
              <p className="v2-problem-ref">— Luke 12:20–21</p>
            </div>
            <ul className="v2-proofs">
              {PROOFS.map(([title, desc]) => (
                <li key={title}>
                  <span className="v2-proof-title">{title}</span>
                  <span className="v2-proof-desc">{desc}</span>
                </li>
              ))}
            </ul>
          </aside>
        </div>
      </section>
    </PublicLayoutV2>
  );
}
