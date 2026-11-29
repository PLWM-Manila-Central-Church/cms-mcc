const API_SRC = 'https://www.youtube.com/iframe_api';
const EMBED = 'https://www.youtube-nocookie.com/embed';
const BLOCKED_PLAYLIST_ITEM = [100, 101, 150];
let apiPromise;

export function youtubeThumbnail(id) {
  return `https://i.ytimg.com/vi/${id}/hqdefault.jpg`;
}

export function youtubeWatchUrl(kind, id) {
  const query = new URLSearchParams(kind === 'playlist' ? { list: id } : { v: id });
  return `https://www.youtube.com/${kind === 'playlist' ? 'playlist' : 'watch'}?${query}`;
}

function loadPlayerApi() {
  if (window.YT?.Player) return Promise.resolve(window.YT);
  if (apiPromise) return apiPromise;

  apiPromise = new Promise((resolve, reject) => {
    const existing = document.querySelector(`script[src="${API_SRC}"]`);
    const script = existing ?? document.createElement('script');
    const previousCallback = window.onYouTubeIframeAPIReady;
    const timeout = window.setTimeout(fail, 10000);

    function detach() {
      window.clearTimeout(timeout);
      script.removeEventListener('error', fail);
      if (window.onYouTubeIframeAPIReady === ready) window.onYouTubeIframeAPIReady = previousCallback;
    }

    function fail() {
      detach();
      if (!existing) script.remove();
      reject(new Error('YouTube player API is unavailable'));
    }

    function ready() {
      detach();
      resolve(window.YT);
      previousCallback?.();
    }

    window.onYouTubeIframeAPIReady = ready;
    script.addEventListener('error', fail, { once: true });
    if (!existing) {
      script.src = API_SRC;
      script.async = true;
      document.head.append(script);
    }
  }).catch((error) => {
    apiPromise = undefined;
    throw error;
  });

  return apiPromise;
}

export function mountYouTubePlayer(host, { kind, id, title, focus, onUnavailable }) {
  const playlist = kind === 'playlist';
  const query = new URLSearchParams({
    enablejsapi: '1',
    origin: window.location.origin,
    playsinline: '1',
    rel: '0',
    start: '0',
  });
  if (playlist) query.set('list', id);

  const frame = document.createElement('iframe');
  frame.className = 'v2-embed-frame';
  frame.src = `${EMBED}/${playlist ? 'videoseries' : encodeURIComponent(id)}?${query}`;
  frame.title = title;
  frame.allow = 'accelerometer; autoplay; encrypted-media; gyroscope; picture-in-picture';
  frame.allowFullscreen = true;
  frame.referrerPolicy = 'strict-origin-when-cross-origin';
  host.append(frame);
  if (focus) frame.focus({ preventScroll: true });

  let player;
  let disposed = false;
  let starting = true;
  let firstIndex = 0;
  function startPlaylist(target) {
    target.loadPlaylist({ listType: 'playlist', list: id, index: firstIndex, startSeconds: 0 });
  }

  loadPlayerApi().then((api) => {
    if (disposed) return;
    player = new api.Player(frame, {
      events: {
        onReady({ target }) {
          if (disposed) return;
          if (playlist) startPlaylist(target);
          else target.loadVideoById({ videoId: id, startSeconds: 0 });
        },
        onStateChange({ target, data }) {
          if (disposed || !starting || data !== api.PlayerState.PLAYING) return;
          starting = false;
          if (target.getCurrentTime() > 1) target.seekTo(0, true);
        },
        onError({ target, data }) {
          if (disposed) return;
          if (playlist && starting && BLOCKED_PLAYLIST_ITEM.includes(data)) {
            const nextIndex = Math.max(firstIndex, target.getPlaylistIndex()) + 1;
            if (nextIndex < (target.getPlaylist()?.length ?? 0)) {
              firstIndex = nextIndex;
              startPlaylist(target);
              return;
            }
          }
          onUnavailable(document.activeElement === frame);
        },
      },
    });
  }).catch(() => {
    // The iframe still has its native controls when the API script is blocked.
  });

  function dispose() {
    if (disposed) return;
    disposed = true;
    try {
      player?.destroy();
    } finally {
      frame.remove();
      window.removeEventListener('pagehide', dispose);
    }
  }

  window.addEventListener('pagehide', dispose);
  return dispose;
}
