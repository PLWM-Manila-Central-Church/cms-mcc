import PublicLayoutV2 from '../PublicLayoutV2';
import { v2Path } from '../base';
import PageHeroV2 from '../blocks/PageHeroV2';
import EmbedFrame from '../blocks/EmbedFrame';
import { SUNDAY_SERMON_PLAYLIST } from '../publicMedia';

const CHANNEL = 'https://www.youtube.com/@PLWMManilaCentralChurch';

const SERVICES = [
  { time: '9:30 AM', label: 'Filipino Sunday Service', pastor: 'Pastor Park HS' },
  { time: '2:00 PM', label: 'Korean Sunday Service', pastor: 'Pastor Park HS' },
];

export default function SundaySermonV2() {
  return (
    <PublicLayoutV2>
      <PageHeroV2
        title="Sunday Sermons"
        deck="Messages preached every Sunday at Manila Central Church"
        breadcrumbs={[
          { label: 'Home', href: v2Path('/') },
          { label: 'Sermons', href: v2Path('/sermon') },
          { label: 'Sunday Sermons' },
        ]}
      />

      <section className="v2-section">
        <div className="v2-wrap v2-media-page">
          <ul className="v2-service-times">
            {SERVICES.map((service) => (
              <li key={service.time}>
                <span className="v2-service-time-chip">{service.time}</span>
                <span className="v2-service-name">{service.label}</span>
                <span className="v2-service-pastor">{service.pastor}</span>
              </li>
            ))}
          </ul>

          <EmbedFrame
            kind={SUNDAY_SERMON_PLAYLIST.kind}
            id={SUNDAY_SERMON_PLAYLIST.id}
            title={SUNDAY_SERMON_PLAYLIST.title}
            poster={SUNDAY_SERMON_PLAYLIST.thumbnail}
          />

          <p className="v2-cta-row">
            <a className="v2-text-link" href={CHANNEL} target="_blank" rel="noopener noreferrer">
              View sermons on YouTube
            </a>
          </p>
        </div>
      </section>
    </PublicLayoutV2>
  );
}
