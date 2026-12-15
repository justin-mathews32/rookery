import type { GothamVideo, VideoOverrides } from '@/data/types';

/** "Search GothamChess on YouTube" link, used where no verified video exists. Never a guessed video id. */
export function gothamSearchUrl(openingName: string): string {
  const q = openingName
    .replace(/[:()]/g, ' ')
    .split(/\s+/)
    .filter(Boolean)
    .map(encodeURIComponent)
    .join('+');
  return `https://www.youtube.com/results?search_query=gothamchess+${q}`;
}

const VIDEO_ID = /^[A-Za-z0-9_-]{11}$/;
export const isVideoId = (id: string): boolean => VIDEO_ID.test(id);

export const watchUrl = (id: string): string => `https://www.youtube.com/watch?v=${id}`;
export const embedUrl = (id: string): string => `https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0`;

/** Lower-case, punctuation to spaces ("Caro-Kann" and "Caro Kann" both become "caro kann"). */
export function normalizeText(s: string): string {
  return s
    .toLowerCase()
    .replace(/[‘’']/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

/** Single words that are too generic to match on their own. */
const STOP = new Set(['english', 'french', 'london', 'spanish', 'russian', 'modern', 'center', 'centre', 'indian', 'queens', 'kings']);

/** Search terms for an opening: its full name, the parts around the colon, and its aliases. */
export function searchTerms(opening: { name: string; aliases: readonly string[] }): string[] {
  const raw = [opening.name, ...opening.name.split(':').map((p) => p.trim()), ...opening.aliases];
  const out = new Set<string>();
  for (const r of raw) {
    const n = normalizeText(r.replace(/\([^)]*\)/g, ' '));
    if (!n) continue;
    const tokens = n.split(' ');
    if (tokens.length === 1 && (n.length < 5 || STOP.has(n))) continue;
    out.add(n);
  }
  return [...out];
}

const hasPhrase = (haystack: string, phrase: string): boolean => ` ${haystack} `.includes(` ${phrase} `);

/**
 * Match videos to openings by title. Longer, more specific terms score higher; ties go to newer
 * videos. Returns up to `perOpening` video ids per opening. Pure: no network.
 */
export function matchVideos(
  videos: readonly GothamVideo[],
  openings: readonly { id: string; name: string; aliases: readonly string[] }[],
  perOpening = 3,
): Record<string, string[]> {
  const normTitles = videos.map((v) => normalizeText(v.title));
  const out: Record<string, string[]> = {};
  for (const o of openings) {
    const terms = searchTerms(o);
    const scored: { id: string; score: number; at: string }[] = [];
    videos.forEach((v, i) => {
      let best = 0;
      for (const t of terms) {
        if (hasPhrase(normTitles[i]!, t)) best = Math.max(best, t.split(' ').length * 100 + t.length);
      }
      if (best > 0) scored.push({ id: v.id, score: best, at: v.publishedAt });
    });
    scored.sort((a, b) => b.score - a.score || b.at.localeCompare(a.at));
    const ids = scored.slice(0, perOpening).map((s) => s.id);
    if (ids.length) out[o.id] = ids;
  }
  return out;
}

/**
 * Final list for an opening: pinned videos first, then automatic matches, minus removals.
 * Anything that is not a known video id from gotham-videos.json is dropped, so a typo in the
 * overrides file can never produce an embed.
 */
export function resolveVideos(
  openingId: string,
  matches: Record<string, string[]>,
  overrides: VideoOverrides,
  known: ReadonlySet<string>,
): string[] {
  const removed = new Set(overrides.remove[openingId] ?? []);
  const ids = [...(overrides.pin[openingId] ?? []), ...(matches[openingId] ?? [])];
  const out: string[] = [];
  for (const id of ids) {
    if (!known.has(id) || !isVideoId(id) || removed.has(id) || out.includes(id)) continue;
    out.push(id);
  }
  return out;
}
