import { useEffect, useState } from 'react';
import watchCatalog from '../../../data/watchPlaylists.json';

const API = (process.env.REACT_APP_API_URL || '/api').replace(/\/+$/, '');
const MCC_CHANNEL = 'manila-central-church';
const SUNDAY_PLAYLIST_ID = 'PLT0Pgr_m_NoI2Y9-ACC5Je43gHaGHEyKK';
export const WATCH_PREVIEW_COUNT = 8;

const sundayPlaylist = watchCatalog.find((channel) => channel.id === MCC_CHANNEL)
  .playlists.find((playlist) => playlist.id === SUNDAY_PLAYLIST_ID);

export const SUNDAY_SERMON_PLAYLIST = {
  ...sundayPlaylist,
  kind: 'playlist',
  title: 'Sunday Sermons — Manila Central Church',
};

const sermonDateFormat = new Intl.DateTimeFormat('en-PH', {
  dateStyle: 'long',
  timeZone: 'Asia/Manila',
});

export function formatSermonDate(publishedAt) {
  return sermonDateFormat.format(new Date(publishedAt));
}

export function watchChannels(media) {
  return watchCatalog.map((channel) => {
    const playlists = media?.channels?.[channel.id];
    if (!Array.isArray(playlists)) return channel;
    if (channel.id !== MCC_CHANNEL) return { ...channel, playlists };

    const current = new Map(playlists.map((playlist) => [playlist.id, playlist]));
    const featured = channel.playlists.slice(0, WATCH_PREVIEW_COUNT).map((entry) => {
      const updated = current.get(entry.id);
      if (!updated) return entry;
      current.delete(entry.id);
      return { ...entry, ...updated, thumbnail: updated.thumbnail ?? entry.thumbnail };
    });
    return { ...channel, playlists: [...featured, ...current.values()] };
  });
}

export function usePublicMedia() {
  const [media, setMedia] = useState(null);

  useEffect(() => {
    const request = new AbortController();
    async function load() {
      try {
        const response = await fetch(`${API}/public/media`, { signal: request.signal });
        if (!response.ok) return;
        const payload = await response.json();
        if (!request.signal.aborted) setMedia(payload?.data ?? null);
      } catch {
        // The Watch catalog and Sunday Sermon playlist are available offline.
      }
    }
    load();
    return () => request.abort();
  }, []);

  return media;
}
