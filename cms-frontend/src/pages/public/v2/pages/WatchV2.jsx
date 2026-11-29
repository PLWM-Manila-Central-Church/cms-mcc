import { useLayoutEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import PublicLayoutV2 from '../PublicLayoutV2';
import EmbedFrame from '../blocks/EmbedFrame';
import Modal from '../blocks/Modal';
import VideoLightbox from '../components/VideoLightbox';
import { usePublicMedia, watchChannels, WATCH_PREVIEW_COUNT as PREVIEW_COUNT } from '../publicMedia';
import './watch.css';

function PlaylistCard({ playlist, channelName, onPlay, buttonRef }) {
  const [failedThumbnail, setFailedThumbnail] = useState(null);
  const titleId = `watch-title-${playlist.id}`;
  const countId = `watch-count-${playlist.id}`;
  const hasCount = Number.isInteger(playlist.videoCount);

  return (
    <li className="v2-watch-card" id={playlist.anchor}>
      <h3>
        <button
          className="v2-watch-card-button"
          type="button"
          ref={buttonRef}
          aria-haspopup="dialog"
          aria-labelledby={titleId}
          aria-describedby={hasCount ? countId : undefined}
          onClick={(event) => onPlay(playlist, channelName, event.currentTarget)}
        >
          <span className="v2-watch-cover">
            <span className="v2-watch-cover-brand" aria-hidden="true">{channelName}</span>
            {playlist.thumbnail && playlist.thumbnail !== failedThumbnail && (
              <img
                key={playlist.thumbnail}
                src={playlist.thumbnail}
                alt=""
                loading="lazy"
                decoding="async"
                onError={() => setFailedThumbnail(playlist.thumbnail)}
              />
            )}
            <span className="v2-watch-card-play" aria-hidden="true">▶</span>
            {hasCount && (
              <span className="v2-watch-video-count" id={countId}>
                {playlist.videoCount} {playlist.videoCount === 1 ? 'video' : 'videos'}
              </span>
            )}
          </span>
          <span className="v2-watch-card-title" id={titleId}>{playlist.title}</span>
        </button>
      </h3>
    </li>
  );
}

function ChannelPlaylists({ channel, onPlay }) {
  const [expanded, setExpanded] = useState(false);
  const firstAdditional = useRef(null);
  const toggle = useRef(null);
  const headingId = `${channel.id}-heading`;
  const gridId = `${channel.id}-playlists`;
  const playlists = expanded ? channel.playlists : channel.playlists.slice(0, PREVIEW_COUNT);

  useLayoutEffect(() => {
    if (expanded) {
      firstAdditional.current?.focus();
    } else if (document.activeElement === toggle.current) {
      toggle.current?.scrollIntoView?.({ block: 'nearest' });
    }
  }, [expanded]);

  return (
    <section className="v2-watch-channel v2-section" id={channel.id} aria-labelledby={headingId}>
      <div className="v2-wrap v2-watch-wrap">
        <header className="v2-watch-channel-header">
          <div className="v2-watch-channel-copy">
            <h2 id={headingId}>{channel.name}</h2>
            <p className="v2-watch-handle">{channel.handle}</p>
            <a className="v2-text-link" href={channel.url} target="_blank" rel="noopener noreferrer">
              View channel on YouTube
            </a>
          </div>
          <img className="v2-watch-channel-photo" src={channel.image} alt="" loading="lazy" decoding="async" />
        </header>

        <ul className="v2-watch-grid" id={gridId}>
          {playlists.map((playlist, index) => (
            <PlaylistCard
              key={playlist.id}
              playlist={playlist}
              channelName={channel.name}
              buttonRef={index === PREVIEW_COUNT ? firstAdditional : undefined}
              onPlay={onPlay}
            />
          ))}
        </ul>

        {channel.playlists.length > PREVIEW_COUNT && (
          <button
            className="v2-btn v2-btn--outline v2-watch-show-more"
            type="button"
            aria-controls={gridId}
            aria-expanded={expanded}
            ref={toggle}
            onClick={() => setExpanded((value) => !value)}
          >
            {expanded ? 'Show fewer playlists' : 'Show more playlists'}
          </button>
        )}
      </div>
    </section>
  );
}

export default function WatchV2() {
  const channels = watchChannels(usePublicMedia());
  const [media, setMedia] = useState(null);
  const dismiss = () => setMedia(null);

  function playPlaylist(playlist, channelName, trigger) {
    setMedia({ playlist, channelName, trigger });
  }

  return (
    <PublicLayoutV2>
      <div className="v2-watch">
        <section className="v2-watch-hero v2-dark" aria-labelledby="v2-watch-heading">
          <picture className="v2-watch-hero-photo">
            <source media="(max-width: 760px)" srcSet="/v2/church-exterior-800.webp" />
            <img src="/mcc.jpg" alt="" width="2048" height="1518" fetchPriority="high" />
          </picture>

          <div className="v2-wrap v2-watch-wrap v2-watch-hero-copy">
            <h1 id="v2-watch-heading">Watch</h1>
            <p>Sermons, Bible seminars, hymns, and retreats from Manila Central Church and Philippine Life Word Mission.</p>
            <button
              className="v2-btn v2-btn--photo"
              type="button"
              aria-haspopup="dialog"
              onClick={(event) => setMedia({ trigger: event.currentTarget })}
            >
              <span aria-hidden="true">▶</span> Play the 2026 Bible Retreat promo
            </button>
          </div>
        </section>

        <nav className="v2-watch-jump" aria-label="YouTube channels">
          <ul className="v2-wrap v2-watch-wrap">
            {channels.map((channel) => (
              <li key={channel.id}>
                <Link to={`#${channel.id}`}>
                  {channel.name} <span aria-hidden="true">↓</span>
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        {channels.map((channel) => (
          <ChannelPlaylists key={channel.id} channel={channel} onPlay={playPlaylist} />
        ))}

        {media?.playlist && (
          <Modal
            className="v2-watch-dialog"
            title={media.playlist.title}
            summary={media.channelName}
            returnFocus={media.trigger}
            onDismiss={dismiss}
          >
            <div className="v2-dialog-player">
              <EmbedFrame
                kind="playlist"
                id={media.playlist.id}
                title={media.playlist.title}
                poster={media.playlist.thumbnail}
                playOnMount
                onRestore={dismiss}
              />
            </div>
          </Modal>
        )}

        {media && !media.playlist && <VideoLightbox open onClose={dismiss} returnFocus={media.trigger} />}
      </div>
    </PublicLayoutV2>
  );
}
