import { useEffect, useRef, useState } from 'react';

export const DEFAULT_HERO_VIDEO = '4v-66wXlQCE';
const HERO_MEDIA_QUERY = '(min-width: 769px) and (prefers-reduced-motion: no-preference)';
const DEFAULT_CLIP = { start: 227, end: 249 };
const YOUTUBE_API = 'https://www.youtube.com/iframe_api';

function whenPlayerReady(initialize, unavailable) {
  if (window.YT?.Player) {
    initialize(window.YT);
    return () => {};
  }

  const previous = window.onYouTubeIframeAPIReady;
  const existing = document.querySelector('script[src="' + YOUTUBE_API + '"]');
  const script = existing ?? document.createElement('script');
  const timeout = window.setTimeout(failed, 10000);

  function detach() {
    window.clearTimeout(timeout);
    script.removeEventListener('error', failed);
    if (window.onYouTubeIframeAPIReady === ready) window.onYouTubeIframeAPIReady = previous;
  }

  function ready() {
    detach();
    previous?.();
    initialize(window.YT);
  }

  function failed() {
    detach();
    if (!existing) script.remove();
    unavailable();
  }

  window.onYouTubeIframeAPIReady = ready;
  script.addEventListener('error', failed, { once: true });
  if (!existing) {
    script.src = YOUTUBE_API;
    script.async = true;
    document.head.append(script);
  }
  return detach;
}

function HeroPlayer({ videoId, heroRef, wantsPlayback }) {
  const hostRef = useRef(null);
  const syncPlayback = useRef(null);
  const [paused, setPaused] = useState(!wantsPlayback.current);
  const [ready, setReady] = useState(false);
  const [hasFrame, setHasFrame] = useState(false);

  useEffect(() => {
    const hero = heroRef.current;
    const host = hostRef.current;
    const clip = videoId === DEFAULT_HERO_VIDEO ? DEFAULT_CLIP : null;
    const bounds = hero.getBoundingClientRect();
    let inView = bounds.bottom > 0 && bounds.top < window.innerHeight;
    let disposed = false;
    let player;
    let playerReady = false;
    let loopTimer;

    function stopLoop() {
      window.clearInterval(loopTimer);
    }

    function shouldPlay() {
      return inView && document.visibilityState !== 'hidden' && wantsPlayback.current;
    }

    function updatePlayback() {
      if (!playerReady || disposed) return;
      if (shouldPlay()) {
        player.playVideo();
      } else {
        stopLoop();
        player.pauseVideo();
      }
    }

    function unavailable() {
      if (disposed) return;
      playerReady = false;
      stopLoop();
      setHasFrame(false);
      setReady(false);
    }

    syncPlayback.current = updatePlayback;
    const observer = typeof IntersectionObserver === 'function' ? new IntersectionObserver(([entry]) => {
      inView = entry.isIntersecting;
      updatePlayback();
    }) : null;
    observer?.observe(hero);
    document.addEventListener('visibilitychange', updatePlayback);

    const detachPlayer = whenPlayerReady((api) => {
      if (disposed || !api?.Player) return;
      const mount = document.createElement('div');
      host.append(mount);
      player = new api.Player(mount, {
        videoId,
        playerVars: {
          origin: window.location.origin,
          autoplay: 0,
          mute: 1,
          controls: 0,
          disablekb: 1,
          rel: 0,
          playsinline: 1,
          start: clip?.start ?? 0,
        },
        events: {
          onReady({ target }) {
            if (disposed) return;
            player = target;
            target.getIframe().tabIndex = -1;
            target.mute();
            playerReady = true;
            setReady(true);
            updatePlayback();
          },
          onStateChange({ target, data }) {
            if (disposed || !playerReady) return;
            stopLoop();
            if (data === api.PlayerState.PLAYING) {
              setHasFrame(true);
              if (!shouldPlay()) {
                target.pauseVideo();
              } else if (clip) {
                loopTimer = window.setInterval(() => {
                  if (target.getCurrentTime() >= clip.end) target.seekTo(clip.start, true);
                }, 500);
              }
            }
            if (data === api.PlayerState.ENDED && shouldPlay()) {
              target.seekTo(clip?.start ?? 0, true);
              target.playVideo();
            }
          },
          onAutoplayBlocked() {
            if (disposed) return;
            wantsPlayback.current = false;
            setPaused(true);
          },
          onError: unavailable,
        },
      });
    }, unavailable);

    return () => {
      disposed = true;
      detachPlayer();
      stopLoop();
      observer?.disconnect();
      document.removeEventListener('visibilitychange', updatePlayback);
      syncPlayback.current = null;
      try {
        player?.destroy();
      } catch {
        host.replaceChildren();
      }
    };
  }, [heroRef, videoId, wantsPlayback]);

  function togglePlayback() {
    wantsPlayback.current = !wantsPlayback.current;
    setPaused(!wantsPlayback.current);
    syncPlayback.current?.();
  }

  return (
    <>
      <div ref={hostRef} className="public-home-video" data-visible={hasFrame} aria-hidden="true" />
      {ready && (
        <button type="button" className="public-home-video-control" onClick={togglePlayback}>
          <span aria-hidden="true">{paused ? '▶' : 'Ⅱ'}</span>
          {paused ? 'Play background video' : 'Pause background video'}
        </button>
      )}
    </>
  );
}

export default function HomeHeroVideo({ videoId, heroRef }) {
  const [canPlay, setCanPlay] = useState(false);
  const wantsPlayback = useRef(true);

  useEffect(() => {
    const media = window.matchMedia(HERO_MEDIA_QUERY);
    const update = () => setCanPlay(media.matches);
    update();
    media.addEventListener('change', update);
    return () => media.removeEventListener('change', update);
  }, []);

  return canPlay && <HeroPlayer key={videoId} videoId={videoId} heroRef={heroRef} wantsPlayback={wantsPlayback} />;
}
