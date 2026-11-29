import { useCallback, useEffect, useRef, useState } from 'react';
import MediaCover from './MediaCover';
import { mountYouTubePlayer, youtubeThumbnail, youtubeWatchUrl } from './youtubePlayer';

function ActivePlayer({ kind, id, title, focus, onUnavailable }) {
  const host = useRef(null);
  useEffect(() => mountYouTubePlayer(host.current, {
    kind, id, title, focus, onUnavailable,
  }), [kind, id, title, focus, onUnavailable]);
  return <div ref={host} />;
}

export default function EmbedFrame({
  kind = 'video',
  id,
  title,
  poster,
  embeddable = true,
  playOnMount = false,
  onPlay,
  onRestore,
}) {
  const [playing, setPlaying] = useState(playOnMount);
  const [unavailable, setUnavailable] = useState(false);
  const youtubeLink = useRef(null);
  const canPlay = embeddable && !unavailable;
  const showPlayer = playing && canPlay;
  const thumbnail = poster ?? (kind === 'video' ? youtubeThumbnail(id) : null);

  const playbackUnavailable = useCallback((restoreFocus) => {
    if (restoreFocus) youtubeLink.current?.focus({ preventScroll: true });
    setUnavailable(true);
  }, []);

  useEffect(() => {
    function restorePreview(event) {
      if (!event.persisted) return;
      setPlaying(false);
      setUnavailable(false);
      onRestore?.();
    }
    window.addEventListener('pageshow', restorePreview);
    return () => window.removeEventListener('pageshow', restorePreview);
  }, [onRestore]);

  return (
    <div className="v2-player">
      <div className={`v2-embed v2-embed--${kind}${showPlayer ? ' v2-embed--active' : ''}`}>
        {showPlayer ? (
          <ActivePlayer kind={kind} id={id} title={title} focus={!playOnMount} onUnavailable={playbackUnavailable} />
        ) : (
          <>
            <MediaCover className="v2-embed-poster" src={thumbnail} />
            {canPlay && (
              <button
                type="button"
                className="v2-embed-play"
                aria-label={`Play ${title}`}
                onClick={() => {
                  onPlay?.();
                  setPlaying(true);
                }}
              >
                <span className="v2-play-icon" aria-hidden="true">▶</span>
                <span className="v2-embed-play-label">{kind === 'playlist' ? 'Play playlist' : 'Play video'}</span>
              </button>
            )}
          </>
        )}
      </div>
      <div className="v2-player-actions">
        {!canPlay && <p role="status">Playback is available on YouTube.</p>}
        <a
          ref={youtubeLink}
          className="v2-text-link"
          href={youtubeWatchUrl(kind, id)}
          target="_blank"
          rel="noopener noreferrer"
        >
          {kind === 'playlist' ? 'Open full playlist on YouTube' : 'Watch on YouTube'}
        </a>
      </div>
    </div>
  );
}
