import PublicLayoutV2 from '../PublicLayoutV2';
import { v2Path } from '../base';
import PageHeroV2 from '../blocks/PageHeroV2';
import VideoSeries from '../blocks/VideoSeries';

const VIDEOS = [
  {
    id: '6jDTQBiD1JY',
    title: 'God Who Created the Heavens and the Earth Is Alive',
    verse: 'Genesis 1:1',
    description: 'You can meet the living God who created the heavens and the earth, governs the history of mankind, loves humanity, and judges the world with righteousness and holiness.',
  },
  { id: 'QTzLZgK_-lI', title: 'Creation and Historical Events in the Bible', verse: 'Isaiah 46:9' },
  { id: 'A1RAGMqa3iI', title: "What Is God's Purpose in Choosing Israel?", verse: 'Isaiah 43:10' },
  { id: 'KG7M8qAHsdY', title: 'Our History and the Future Through the Bible', verse: 'Matthew 24:3' },
  { id: '-I4DKbntDTY', title: "What Is the End of Human History and God's Kingdom?", verse: 'Revelation 20:4' },
];

export default function BibleSeminarAdultsV2() {
  return (
    <PublicLayoutV2>
      <PageHeroV2
        title="Bible Seminar for Adults"
        deck="Five video sessions from creation and the history of Israel to salvation through Jesus Christ."
        breadcrumbs={[
          { label: 'Home', href: v2Path('/') },
          { label: 'Bible Seminar', href: v2Path('/bible-seminar') },
          { label: 'For Adults' },
        ]}
      />
      <section className="v2-section">
        <div className="v2-wrap">
          <VideoSeries videos={VIDEOS} />
        </div>
      </section>
    </PublicLayoutV2>
  );
}
