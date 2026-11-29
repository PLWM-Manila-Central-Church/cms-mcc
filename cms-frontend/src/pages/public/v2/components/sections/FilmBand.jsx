import { useState } from 'react';
import VideoLightbox from '../VideoLightbox';
import MediaCover from '../../blocks/MediaCover';
import { youtubeThumbnail } from '../../blocks/youtubePlayer';
import { FILM } from '../../content';

export default function FilmBand() {
  const [trigger, setTrigger] = useState(null);

  return (
    <section className="v2-film" aria-labelledby="v2-film-heading">
      <button
        type="button"
        className="v2-film-play"
        aria-label="Watch the 2026 Bible Retreat film"
        onClick={(event) => setTrigger(event.currentTarget)}
      >
        <MediaCover className="v2-film-poster" src={youtubeThumbnail(FILM.videoId)} />
        <span className="v2-play-icon" aria-hidden="true">▶</span>
        <span className="v2-film-caption">
          <strong id="v2-film-heading">2026 Bible Retreat</strong>
          <span>Watch the film · {FILM.duration}</span>
        </span>
      </button>
      {trigger && <VideoLightbox returnFocus={trigger} onClose={() => setTrigger(null)} open />}
    </section>
  );
}
