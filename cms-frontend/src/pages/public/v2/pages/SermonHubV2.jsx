import { Link } from 'react-router-dom';
import PublicLayoutV2 from '../PublicLayoutV2';
import { v2Path } from '../base';
import PageHeroV2 from '../blocks/PageHeroV2';
import IndexRow from '../blocks/IndexRow';
import MediaCover from '../blocks/MediaCover';
import { youtubeThumbnail } from '../blocks/youtubePlayer';
import { formatSermonDate, SUNDAY_SERMON_PLAYLIST, usePublicMedia } from '../publicMedia';

export default function SermonHubV2() {
  const sermon = usePublicMedia()?.latestSermon;
  const poster = sermon ? sermon.thumbnail ?? youtubeThumbnail(sermon.id) : SUNDAY_SERMON_PLAYLIST.thumbnail;

  return (
    <PublicLayoutV2>
      <PageHeroV2
        title="Sermons"
        deck="Messages from the Word of God at Manila Central Church."
        action={<Link className="v2-btn v2-btn--primary" to={v2Path('/watch')}>Browse YouTube playlists</Link>}
      />
      <section className="v2-section">
        <div className="v2-wrap v2-sermon-index">
          <article className="v2-sermon-lead v2-dark">
            <h2>Latest Sermon</h2>
            <MediaCover className="v2-sermon-cover" src={poster} />
            {sermon ? (
              <>
                <h3>{sermon.title}</h3>
                <p><time dateTime={sermon.publishedAt}>{formatSermonDate(sermon.publishedAt)}</time></p>
              </>
            ) : (
              <p>Watch messages from our Sunday services.</p>
            )}
            <Link className="v2-btn v2-btn--photo" to={v2Path('/sermon/latest')}>Watch the latest sermon</Link>
          </article>
          <div className="v2-index-list">
            <IndexRow
              title="Sunday Sermons"
              desc="Messages from the Filipino and Korean Sunday services."
              href={v2Path('/sermon/sunday')}
            />
            <IndexRow
              title="Christian Life Seminar"
              desc="Teachings on living a godly, Spirit-filled Christian life."
              href={v2Path('/sermon/christian-life')}
            />
          </div>
        </div>
      </section>
    </PublicLayoutV2>
  );
}
