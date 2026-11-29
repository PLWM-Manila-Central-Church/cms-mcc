"use strict";

const YOUTUBE_API = "https://www.googleapis.com/youtube/v3";
const SUNDAY_PLAYLIST = "PLT0Pgr_m_NoI2Y9-ACC5Je43gHaGHEyKK";
const CHANNEL_HANDLES = {
  "manila-central-church": "@PLWMManilaCentralChurch",
  "philippine-life-word-mission": "@PhilippineLifeWordMission",
};
const REFRESH_INTERVAL = 30 * 60 * 1000;
const REFRESH_TIMEOUT = 8000;
const MAX_RESULTS = 50;

/**
 * Each channel holds its public playlists or null before its first successful fetch.
 * A playlist has id, title, thumbnail, videoCount, and publishedAt.
 * A latest sermon has id, title, thumbnail, publishedAt, and embeddable.
 */
let cachedMedia = {
  channels: {
    "manila-central-church": null,
    "philippine-life-word-mission": null,
  },
  latestSermon: null,
};
let refreshAfter = 0;
let inFlight;

async function youtubeList(resource, params, apiKey, signal) {
  const query = new URLSearchParams(params);
  const response = await fetch(`${YOUTUBE_API}/${resource}?${query}`, {
    headers: { "X-Goog-Api-Key": apiKey },
    signal,
  });
  if (!response.ok) throw new Error(`YouTube ${resource} returned HTTP ${response.status}`);
  const page = await response.json();
  if (!Array.isArray(page?.items)) throw new Error(`Invalid YouTube ${resource} response`);
  return page;
}

async function listAll(resource, params, apiKey, signal) {
  const items = [];
  const tokens = new Set();
  let pageToken;
  do {
    const page = await youtubeList(resource, {
      ...params,
      maxResults: MAX_RESULTS,
      ...(pageToken && { pageToken }),
    }, apiKey, signal);
    items.push(...page.items);
    pageToken = page.nextPageToken;
    if (pageToken && (typeof pageToken !== "string" || tokens.has(pageToken))) {
      throw new Error(`Invalid YouTube ${resource} page token`);
    }
    tokens.add(pageToken);
  } while (pageToken);
  return items;
}

function thumbnailUrl(thumbnails) {
  for (const size of ["maxres", "standard", "high", "medium", "default"]) {
    const url = thumbnails?.[size]?.url;
    if (typeof url === "string" && /^https:\/\/(?:[\w-]+\.ytimg\.com|img\.youtube\.com)\//i.test(url)) {
      return url;
    }
  }
  return null;
}

function newestFirst(a, b) {
  return (Date.parse(b.publishedAt) || 0) - (Date.parse(a.publishedAt) || 0) || a.id.localeCompare(b.id);
}

async function fetchChannelPlaylists(handle, apiKey, signal) {
  const channel = await youtubeList("channels", { part: "id", forHandle: handle }, apiKey, signal);
  const channelId = channel.items[0]?.id;
  if (typeof channelId !== "string" || !/^UC[\w-]{22}$/.test(channelId)) {
    throw new Error(`YouTube channel is unavailable for ${handle}`);
  }

  const items = await listAll("playlists", {
    part: "snippet,contentDetails,status",
    channelId,
  }, apiKey, signal);
  const playlists = new Map();
  for (const item of items) {
    if (item?.status?.privacyStatus !== "public" || typeof item.id !== "string" || !/^[\w-]{1,128}$/.test(item.id)) continue;
    const title = item.snippet?.title;
    if (typeof title !== "string" || !title.trim()) continue;
    const count = item.contentDetails?.itemCount;
    playlists.set(item.id, {
      id: item.id,
      title,
      thumbnail: thumbnailUrl(item.snippet.thumbnails),
      videoCount: Number.isInteger(count) && count >= 0 ? count : null,
      publishedAt: Number.isFinite(Date.parse(item.snippet.publishedAt)) ? item.snippet.publishedAt : null,
    });
  }
  return [...playlists.values()].sort(newestFirst);
}

async function fetchLatestSermon(apiKey, signal) {
  const items = await listAll("playlistItems", {
    part: "contentDetails",
    playlistId: SUNDAY_PLAYLIST,
  }, apiKey, signal);
  const ids = [...new Set(items.map((item) => item?.contentDetails?.videoId))]
    .filter((id) => typeof id === "string" && /^[\w-]{11}$/.test(id));

  const batches = [];
  for (let offset = 0; offset < ids.length; offset += MAX_RESULTS) {
    batches.push(youtubeList("videos", {
      part: "snippet,status",
      id: ids.slice(offset, offset + MAX_RESULTS).join(","),
    }, apiKey, signal));
  }
  const videos = (await Promise.all(batches)).flatMap((page) => page.items);
  const requested = new Set(ids);
  const sermons = [];
  for (const video of videos) {
    if (!requested.has(video?.id) || video.status?.privacyStatus !== "public") continue;
    const { title, publishedAt, thumbnails, liveBroadcastContent } = video.snippet ?? {};
    if (liveBroadcastContent === "live" || liveBroadcastContent === "upcoming") continue;
    if (typeof title !== "string" || !title.trim() || !Number.isFinite(Date.parse(publishedAt))) continue;
    sermons.push({
      id: video.id,
      title,
      thumbnail: thumbnailUrl(thumbnails),
      publishedAt,
      embeddable: video.status.embeddable === true,
    });
  }
  return sermons.sort(newestFirst)[0] ?? null;
}

async function refreshMedia(apiKey) {
  const signal = AbortSignal.timeout(REFRESH_TIMEOUT);
  const channels = Object.entries(CHANNEL_HANDLES);
  const [latest, ...playlists] = await Promise.allSettled([
    fetchLatestSermon(apiKey, signal),
    ...channels.map(([, handle]) => fetchChannelPlaylists(handle, apiKey, signal)),
  ]);

  cachedMedia = {
    latestSermon: latest.status === "fulfilled" ? latest.value : cachedMedia.latestSermon,
    channels: Object.fromEntries(channels.map(([name], index) => {
      const result = playlists[index];
      return [name, result.status === "fulfilled" ? result.value : cachedMedia.channels[name]];
    })),
  };
  return cachedMedia;
}

exports.getPublicMedia = async () => {
  const apiKey = process.env.YOUTUBE_DATA_API_KEY?.trim();
  if (!apiKey || Date.now() < refreshAfter) return cachedMedia;
  if (!inFlight) {
    inFlight = refreshMedia(apiKey).finally(() => {
      refreshAfter = Date.now() + REFRESH_INTERVAL;
      inFlight = undefined;
    });
  }
  return inFlight;
};
