import PublicLayoutV2 from '../PublicLayoutV2';
import { v2Path } from '../base';
import PageHeroV2 from '../blocks/PageHeroV2';
import VideoSeries from '../blocks/VideoSeries';

const CHANNEL = 'https://www.youtube.com/@PLWMManilaCentralChurch';

const SERMONS = [
  { id: 'Y08A1zp1QH8', title: 'Christian Life Seminar — Sermon 1' },
  { id: 'tkGdumFkYPk', title: 'Christian Life Seminar — Sermon 2' },
];

export default function ChristianLifeV2() {
  return (
    <PublicLayoutV2>
      <PageHeroV2
        title="Christian Life Seminar"
        deck="Teachings on living a godly, Spirit-filled Christian life"
        breadcrumbs={[
          { label: 'Home', href: v2Path('/') },
          { label: 'Sermons', href: v2Path('/sermon') },
          { label: 'Christian Life Seminar' },
        ]}
      />

      <section className="v2-section">
        <div className="v2-wrap">
          <p className="v2-lead v2-lead--narrow">
            The Christian Life Seminar is a teaching series that helps believers understand what it
            means to live as a child of God — walking in the Spirit, growing in faith, and bearing
            fruit for His Kingdom.
          </p>

          <VideoSeries videos={SERMONS} label="Sermons" itemLabel="Sermon" />

          <p className="v2-cta-row">
            <a className="v2-text-link" href={CHANNEL} target="_blank" rel="noopener noreferrer">
              View the church YouTube channel
            </a>
          </p>
        </div>
      </section>
    </PublicLayoutV2>
  );
}
