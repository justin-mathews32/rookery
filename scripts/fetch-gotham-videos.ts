// Fetches every GothamChess upload via the YouTube Data API v3 and matches titles to openings.
//   channels.list (forHandle=GothamChess) -> uploads playlist -> playlistItems.list (paged)
// Deliberately does NOT use search.list (it has a small daily quota: 100 units per call).
// Reads YOUTUBE_API_KEY from .env. Without a key this step is skipped and the app shows search links.
//
// Writes:  src/data/gotham-videos.json   (id, title, publishedAt, thumbnail — from the API only)
//          src/data/video-matches.json   (openingId -> up to 3 video ids, by fuzzy title match)
// Hand-edit src/data/video-overrides.json to pin or remove matches. Never write a video id by hand
// unless it exists in gotham-videos.json: unknown ids are ignored.
// Usage: npx tsx scripts/fetch-gotham-videos.ts
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import type { GothamVideo, GothamVideoFile } from '../src/data/types';
import { OPENING_SOURCES } from '../src/data/repertoire/index';
import { matchVideos } from '../src/lib/videos';
import { DATA_DIR } from './config';
import { loadEnv } from './env';

const API = 'https://www.googleapis.com/youtube/v3';

async function api<T>(path: string, params: Record<string, string>, key: string): Promise<T> {
  const url = `${API}/${path}?${new URLSearchParams({ ...params, key })}`;
  const res = await fetch(url);
  if (!res.ok) {
    const body = (await res.json().catch(() => null)) as { error?: { message?: string } } | null;
    throw new Error(`YouTube API ${path} failed (HTTP ${res.status}): ${body?.error?.message ?? 'no details'}`);
  }
  return (await res.json()) as T;
}

interface ChannelsResponse {
  items?: { id: string; snippet?: { title?: string }; contentDetails?: { relatedPlaylists?: { uploads?: string } } }[];
}
interface PlaylistResponse {
  nextPageToken?: string;
  items?: {
    snippet?: {
      title?: string;
      publishedAt?: string;
      resourceId?: { videoId?: string };
      thumbnails?: Record<string, { url?: string }>;
    };
    contentDetails?: { videoId?: string; videoPublishedAt?: string };
  }[];
}

const bestThumb = (t: Record<string, { url?: string }> | undefined): string | null =>
  t?.maxres?.url ?? t?.standard?.url ?? t?.high?.url ?? t?.medium?.url ?? t?.default?.url ?? null;

async function main() {
  const key = loadEnv().YOUTUBE_API_KEY;
  if (!key) {
    console.log('fetch-gotham-videos: YOUTUBE_API_KEY not set in .env — skipping.');
    console.log('  Every opening will show a "Search GothamChess on YouTube" link until videos are fetched.');
    console.log('  Create a key (YouTube Data API v3) at https://console.cloud.google.com/apis/credentials and add it to .env.');
    return;
  }

  const ch = await api<ChannelsResponse>('channels', { part: 'contentDetails,snippet', forHandle: 'GothamChess' }, key);
  const channel = ch.items?.[0];
  const uploads = channel?.contentDetails?.relatedPlaylists?.uploads;
  if (!channel || !uploads) throw new Error('Could not resolve the GothamChess channel (forHandle=GothamChess).');
  console.log(`channel: ${channel.snippet?.title} (${channel.id}), uploads playlist ${uploads}`);

  const videos: GothamVideo[] = [];
  let pageToken: string | undefined;
  let pages = 0;
  do {
    const page = await api<PlaylistResponse>(
      'playlistItems',
      { part: 'snippet,contentDetails', playlistId: uploads, maxResults: '50', ...(pageToken ? { pageToken } : {}) },
      key,
    );
    for (const it of page.items ?? []) {
      const id = it.contentDetails?.videoId ?? it.snippet?.resourceId?.videoId;
      const title = it.snippet?.title;
      const thumbnail = bestThumb(it.snippet?.thumbnails);
      // private/deleted videos have placeholder titles and no thumbnails: skip them
      if (!id || !title || title === 'Private video' || title === 'Deleted video' || !thumbnail) continue;
      videos.push({ id, title, publishedAt: it.contentDetails?.videoPublishedAt ?? it.snippet?.publishedAt ?? '', thumbnail });
    }
    pageToken = page.nextPageToken;
    pages++;
    process.stdout.write(`\r  ${videos.length} videos (${pages} pages)`);
  } while (pageToken);
  process.stdout.write('\n');

  videos.sort((a, b) => b.publishedAt.localeCompare(a.publishedAt));
  const file: GothamVideoFile = {
    generatedAt: new Date().toISOString(),
    channel: { id: channel.id, title: channel.snippet?.title ?? 'GothamChess', uploadsPlaylist: uploads },
    videos,
  };
  writeFileSync(join(DATA_DIR, 'gotham-videos.json'), JSON.stringify(file, null, 1));

  const matches = matchVideos(videos, OPENING_SOURCES.map((o) => ({ id: o.id, name: o.name, aliases: o.aliases ?? [] })));
  writeFileSync(join(DATA_DIR, 'video-matches.json'), JSON.stringify(matches, null, 1));
  const matched = Object.keys(matches).length;
  console.log(`gotham-videos.json: ${videos.length} videos. video-matches.json: ${matched} of ${OPENING_SOURCES.length} openings matched.`);
  const unmatched = OPENING_SOURCES.filter((o) => !matches[o.id]).map((o) => o.id);
  if (unmatched.length) console.log(`No video matched: ${unmatched.join(', ')}  (add pins in src/data/video-overrides.json)`);
}

main().catch((e) => {
  console.error(e instanceof Error ? e.message : e);
  process.exit(1);
});
