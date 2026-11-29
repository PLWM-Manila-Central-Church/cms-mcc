"use strict";

const express = require("express");
const request = require("supertest");

jest.mock("../src/models", () => ({}));

const MCC = "manila-central-church";
const PLWM = "philippine-life-word-mission";
const MCC_ID = `UC${"a".repeat(22)}`;
const PLWM_ID = `UC${"b".repeat(22)}`;
const SUNDAY_PLAYLIST = "PLT0Pgr_m_NoI2Y9-ACC5Je43gHaGHEyKK";
const OLD_SERMON = "oldsermon01";
const NEW_SERMON = "newsermon01";
const SCHEDULED = "upcoming001";
const PRIVATE = "privaterec1";
const NO_LONGER_AVAILABLE = "deletedvid1";
const PUBLISHED_EARLIER = "2026-11-14T06:00:00Z";
const PUBLISHED_LATER = "2026-11-21T06:00:00Z";
const THIRD_SERMON = "newsermon02";
const MAX_AGE = 30 * 60 * 1000;

function video(id, publishedAt, { privacy = "public", live = "none", embeddable = true } = {}) {
  return {
    id,
    snippet: {
      title: `Sermon ${id}`,
      publishedAt,
      liveBroadcastContent: live,
      thumbnails: { high: { url: `https://i.ytimg.com/vi/${id}/hqdefault.jpg` } },
    },
    status: { privacyStatus: privacy, embeddable },
  };
}

function playlist(id, publishedAt, count, privacy = "public") {
  return {
    id,
    snippet: {
      title: `Playlist ${id}`,
      publishedAt,
      thumbnails: { high: { url: `https://i.ytimg.com/pl_c/${id}/cover.jpg` } },
    },
    status: { privacyStatus: privacy },
    contentDetails: { itemCount: count },
  };
}

function jsonPage(items, nextPageToken) {
  return new Response(JSON.stringify({ items, nextPageToken }));
}

let app;
let now;
let originalFetch;
let originalKey;
let upstream;

beforeEach(() => {
  jest.resetModules();
  originalKey = process.env.YOUTUBE_DATA_API_KEY;
  process.env.YOUTUBE_DATA_API_KEY = "local-test-key";
  originalFetch = global.fetch;
  global.fetch = jest.fn();
  now = Date.parse("2026-11-28T00:00:00Z");
  jest.spyOn(Date, "now").mockImplementation(() => now);

  app = express();
  app.use("/api/public", require("../src/routes/public.routes"));
  upstream = {
    mccCount: 2,
    newest: NEW_SERMON,
    reportPlwmUnavailable: false,
  };

  global.fetch.mockImplementation(async (url, options) => {
    options.signal.throwIfAborted();
    expect(url).not.toContain("local-test-key");
    expect(options.headers["X-Goog-Api-Key"]).toBe("local-test-key");
    const { pathname, searchParams } = new URL(url);
    if (pathname.endsWith("/channels")) {
      return jsonPage([{ id: searchParams.get("forHandle") === "@PLWMManilaCentralChurch" ? MCC_ID : PLWM_ID }]);
    }
    if (pathname.endsWith("/playlists") && searchParams.get("channelId") === PLWM_ID) {
      if (upstream.reportPlwmUnavailable) return new Response(null, { status: 503 });
      if (searchParams.get("pageToken")) return jsonPage([playlist("PLnewest", PUBLISHED_LATER, 5)]);
      return jsonPage([playlist("PLolder", PUBLISHED_EARLIER, 7)], "more-playlists");
    }
    if (pathname.endsWith("/playlists")) {
      return jsonPage([
        playlist("PLe0YH-Ko78MA", PUBLISHED_EARLIER, upstream.mccCount),
        playlist("PLnotPublic", PUBLISHED_LATER, 1, "unlisted"),
      ]);
    }
    if (pathname.endsWith("/playlistItems")) {
      expect(searchParams.get("playlistId")).toBe(SUNDAY_PLAYLIST);
      const entries = searchParams.has("pageToken")
        ? [upstream.newest, SCHEDULED, PRIVATE, NO_LONGER_AVAILABLE]
        : [OLD_SERMON, ...Array.from({ length: 49 }, (_, index) => `video${String(index).padStart(6, "0")}`)];
      return jsonPage(
        entries.map((videoId) => ({ contentDetails: { videoId } })),
        searchParams.has("pageToken") ? undefined : "more-sermons",
      );
    }
    if (pathname.endsWith("/videos")) {
      const ids = searchParams.get("id").split(",");
      expect(ids.length).toBeLessThanOrEqual(50);
      const records = [
        video(OLD_SERMON, PUBLISHED_EARLIER),
        video(upstream.newest, PUBLISHED_LATER, { embeddable: upstream.newest !== THIRD_SERMON }),
        video(SCHEDULED, "2026-11-27T06:00:00Z", { live: "upcoming" }),
        video(PRIVATE, "2026-11-27T06:00:00Z", { privacy: "private" }),
      ];
      return jsonPage(records.filter(({ id }) => ids.includes(id)));
    }
    throw new Error(`Unexpected upstream request for ${pathname}`);
  });
});

afterEach(() => {
  global.fetch = originalFetch;
  if (originalKey === undefined) delete process.env.YOUTUBE_DATA_API_KEY;
  else process.env.YOUTUBE_DATA_API_KEY = originalKey;
  jest.restoreAllMocks();
});

test("returns an unauthenticated feed without contacting YouTube when there is no key", async () => {
  delete process.env.YOUTUBE_DATA_API_KEY;
  const response = await request(app).get("/api/public/media").expect(200).expect("Cache-Control", "no-store");
  expect(response.body).toEqual({ success: true, data: { channels: { [MCC]: null, [PLWM]: null }, latestSermon: null } });
  expect(global.fetch).not.toHaveBeenCalled();
});

test("pages through public playlists and chooses the newest published sermon across video batches", async () => {
  const first = request(app).get("/api/public/media");
  const second = request(app).get("/api/public/media");
  const [response, concurrent] = await Promise.all([first, second]);
  expect(response.status).toBe(200);
  expect(concurrent.body).toEqual(response.body);
  expect(global.fetch.mock.calls.filter(([url]) => new URL(url).pathname.endsWith("/channels"))).toHaveLength(2);
  expect(response.body.data.channels[MCC]).toMatchObject([{ id: "PLe0YH-Ko78MA", videoCount: 2 }]);
  expect(response.body.data.channels[PLWM].map(({ id }) => id)).toEqual(["PLnewest", "PLolder"]);
  expect(response.body.data.latestSermon).toEqual({
    id: NEW_SERMON,
    title: `Sermon ${NEW_SERMON}`,
    publishedAt: PUBLISHED_LATER,
    thumbnail: `https://i.ytimg.com/vi/${NEW_SERMON}/hqdefault.jpg`,
    embeddable: true,
  });
});

test("refreshes after thirty minutes and retains each last successful result when its source fails", async () => {
  const initial = await request(app).get("/api/public/media").expect(200);
  const initialCalls = global.fetch.mock.calls.length;
  upstream.mccCount = 3;
  upstream.newest = THIRD_SERMON;
  upstream.reportPlwmUnavailable = true;
  now += MAX_AGE - 1;

  expect((await request(app).get("/api/public/media")).body).toEqual(initial.body);
  expect(global.fetch).toHaveBeenCalledTimes(initialCalls);

  now += 1;
  const refreshed = await request(app).get("/api/public/media").expect(200);
  expect(refreshed.body.data.channels[MCC][0].videoCount).toBe(3);
  expect(refreshed.body.data.channels[PLWM]).toEqual(initial.body.data.channels[PLWM]);
  expect(refreshed.body.data.latestSermon).toMatchObject({
    id: THIRD_SERMON,
    thumbnail: `https://i.ytimg.com/vi/${THIRD_SERMON}/hqdefault.jpg`,
    embeddable: false,
  });

  now += MAX_AGE;
  jest.spyOn(AbortSignal, "timeout").mockReturnValue(
    AbortSignal.abort(new DOMException("YouTube request timed out", "TimeoutError")),
  );
  expect((await request(app).get("/api/public/media").expect(200)).body).toEqual(refreshed.body);
});
