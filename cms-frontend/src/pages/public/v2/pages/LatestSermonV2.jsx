import { useState } from 'react';
import PublicLayoutV2 from '../PublicLayoutV2';
import { v2Path } from '../base';
import PageHeroV2 from '../blocks/PageHeroV2';
import EmbedFrame from '../blocks/EmbedFrame';
import { formatSermonDate, SUNDAY_SERMON_PLAYLIST, usePublicMedia } from '../publicMedia';

export default function LatestSermonV2() {
  const latestSermon = usePublicMedia()?.latestSermon;
  const [selected, setSelected] = useState(null);
  const media = selected ?? latestSermon ?? SUNDAY_SERMON_PLAYLIST;

  return (
    <PublicLayoutV2>
      <PageHeroV2
        title="Latest Sermon"
        deck="Watch Sunday messages from Manila Central Church."
        breadcrumbs={[
          { label: 'Home', href: v2Path('/') },
          { label: 'Sermons', href: v2Path('/sermon') },
          { label: 'Latest Sermon' },
        ]}
      />

      <section className="v2-section">
        <div className="v2-wrap v2-media-page">
          <header className="v2-sermon-details">
            <h2>{media.title}</h2>
            {media.publishedAt && (
              <time dateTime={media.publishedAt}>{formatSermonDate(media.publishedAt)}</time>
            )}
          </header>
          <EmbedFrame
            key={media.id}
            kind={media.kind}
            id={media.id}
            title={media.title}
            poster={media.thumbnail}
            embeddable={media.embeddable}
            onPlay={() => setSelected(media)}
            onRestore={() => setSelected(null)}
          />
        </div>
      </section>
    </PublicLayoutV2>
  );
}
