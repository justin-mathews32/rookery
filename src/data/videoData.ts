import { useEffect, useState } from 'react';
import type { GothamVideo, GothamVideoFile, VideoOverrides } from './types';
import { resolveVideos } from '@/lib/videos';

export interface VideoData {
  /** True once scripts/fetch-gotham-videos.ts has run with a key. */
  hasData: boolean;
  videosFor: (openingId: string) => GothamVideo[];
}

const EMPTY: VideoData = { hasData: false, videosFor: () => [] };

let cached: Promise<VideoData> | null = null;

/** Videos come only from the generated JSON (YouTube API output) plus hand-edited overrides. */
export function loadVideoData(): Promise<VideoData> {
  cached ??= Promise.all([
    import('./gotham-videos.json'),
    import('./video-matches.json'),
    import('./video-overrides.json'),
  ])
    .then(([v, m, o]) => {
      const file = v.default as unknown as GothamVideoFile;
      const byId = new Map(file.videos.map((x) => [x.id, x]));
      const known = new Set(byId.keys());
      const matches = m.default as unknown as Record<string, string[]>;
      const overrides = o.default as unknown as VideoOverrides;
      return {
        hasData: file.videos.length > 0,
        videosFor: (id: string) => resolveVideos(id, matches, overrides, known).map((x) => byId.get(x)!),
      };
    })
    .catch(() => EMPTY);
  return cached;
}

export function useVideoData(): VideoData | null {
  const [data, setData] = useState<VideoData | null>(null);
  useEffect(() => {
    let alive = true;
    loadVideoData().then((d) => alive && setData(d));
    return () => {
      alive = false;
    };
  }, []);
  return data;
}
