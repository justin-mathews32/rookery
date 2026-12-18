import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { OPENING_SOURCES } from '@/data/repertoire/index';
import type { GothamVideo, GothamVideoFile, VideoOverrides } from '@/data/types';
import { embedUrl, gothamSearchUrl, isVideoId, matchVideos, normalizeText, resolveVideos, searchTerms, watchUrl } from '@/lib/videos';

// Test fixtures only: obviously fake ids and titles, never shipped or shown in the app.
const v = (id: string, title: string, at = '2024-01-01T00:00:00Z'): GothamVideo => ({ id, title, publishedAt: at, thumbnail: 'https://example.invalid/t.jpg' });
const FIX = [
  v('FIXTUREAAA1', 'The Caro Kann Defense: Complete Guide', '2023-05-01T00:00:00Z'),
  v('FIXTUREAAA2', 'Destroy everyone with the Fried Liver Attack', '2023-06-01T00:00:00Z'),
  v('FIXTUREAAA3', "Beating the King's Gambit", '2022-01-01T00:00:00Z'),
  v('FIXTUREAAA4', 'Italian Game: Giuoco Piano explained', '2022-02-01T00:00:00Z'),
  v('FIXTUREAAA5', 'The London System in 10 minutes', '2021-01-01T00:00:00Z'),
  v('FIXTUREAAA6', 'Caro-Kann Advance Variation traps', '2024-03-01T00:00:00Z'),
  v('FIXTUREAAA7', 'Speedrun to 2000 Elo', '2024-04-01T00:00:00Z'),
];
const OPENINGS = OPENING_SOURCES.map((o) => ({ id: o.id, name: o.name, aliases: o.aliases ?? [] }));

describe('title matching', () => {
  it('normalizes punctuation so Caro-Kann and Caro Kann are the same', () => {
    expect(normalizeText('Caro-Kann Defense!')).toBe('caro kann defense');
    expect(normalizeText("King's Gambit")).toBe('kings gambit');
  });

  it('builds search terms from the name, its parts and aliases, dropping generic single words', () => {
    const t = searchTerms({ name: 'Italian Game: Giuoco Piano', aliases: ['Giuoco Piano', 'French', 'QGD'] });
    expect(t).toContain('italian game giuoco piano');
    expect(t).toContain('giuoco piano');
    expect(t).not.toContain('french'); // too generic
    expect(t).not.toContain('qgd'); // too short
  });

  it('matches openings to the right videos, most specific first, and ignores unrelated titles', () => {
    const m = matchVideos(FIX, OPENINGS);
    // the title with the full name "Caro Kann Defense" outranks the one that only says "Caro-Kann"
    expect(m['caro-kann']).toEqual(['FIXTUREAAA1', 'FIXTUREAAA6']);
    expect(m['fried-liver-attack']).toEqual(['FIXTUREAAA2']);
    expect(m['kings-gambit']).toContain('FIXTUREAAA3');
    expect(m['italian-giuoco-piano']?.[0]).toBe('FIXTUREAAA4'); // the specific name beats the generic one
    expect(m['london-system']).toEqual(['FIXTUREAAA5']);
    for (const ids of Object.values(m)) expect(ids).not.toContain('FIXTUREAAA7');
    expect(m['scotch-game']).toBeUndefined();
  });

  it('breaks ties by newest video, and caps matches per opening', () => {
    const many = Array.from({ length: 6 }, (_, i) => v(`FIXTUREBBB${i}`, `Caro Kann lesson ${i}`, `2024-0${i + 1}-01T00:00:00Z`));
    const capped = matchVideos(many, OPENINGS, 3)['caro-kann']!;
    expect(capped).toHaveLength(3);
    expect(capped[0]).toBe('FIXTUREBBB5'); // newest first
  });
});

describe('overrides', () => {
  const known = new Set(FIX.map((x) => x.id));
  const matches = { 'caro-kann': ['FIXTUREAAA6', 'FIXTUREAAA1'] };
  const none: VideoOverrides = { pin: {}, remove: {} };

  it('pinned videos come first and removed ones disappear', () => {
    expect(resolveVideos('caro-kann', matches, none, known)).toEqual(['FIXTUREAAA6', 'FIXTUREAAA1']);
    expect(resolveVideos('caro-kann', matches, { pin: { 'caro-kann': ['FIXTUREAAA2'] }, remove: {} }, known)).toEqual(['FIXTUREAAA2', 'FIXTUREAAA6', 'FIXTUREAAA1']);
    expect(resolveVideos('caro-kann', matches, { pin: {}, remove: { 'caro-kann': ['FIXTUREAAA6'] } }, known)).toEqual(['FIXTUREAAA1']);
  });

  it('never invents a video: ids that are not in the fetched list are dropped', () => {
    expect(resolveVideos('caro-kann', matches, { pin: { 'caro-kann': ['TYPO1234567'] }, remove: {} }, known)).toEqual(['FIXTUREAAA6', 'FIXTUREAAA1']);
    expect(resolveVideos('x', {}, { pin: { x: ['short'] }, remove: {} }, new Set(['short']))).toEqual([]); // not a valid id shape
    expect(resolveVideos('caro-kann', matches, none, new Set())).toEqual([]);
  });

  it('de-duplicates a pin that is also matched', () => {
    expect(resolveVideos('caro-kann', matches, { pin: { 'caro-kann': ['FIXTUREAAA1'] }, remove: {} }, known)).toEqual(['FIXTUREAAA1', 'FIXTUREAAA6']);
  });
});

describe('urls', () => {
  it('builds the search link as youtube.com/results?search_query=gothamchess+<name>', () => {
    expect(gothamSearchUrl('Caro-Kann Defense')).toBe('https://www.youtube.com/results?search_query=gothamchess+Caro-Kann+Defense');
    expect(gothamSearchUrl("Queen's Gambit")).toBe("https://www.youtube.com/results?search_query=gothamchess+Queen's+Gambit");
    expect(gothamSearchUrl('Italian Game: Giuoco Piano')).toBe('https://www.youtube.com/results?search_query=gothamchess+Italian+Game+Giuoco+Piano');
  });

  it('embeds only via youtube-nocookie and validates ids', () => {
    expect(embedUrl('abcdefghijk')).toMatch(/^https:\/\/www\.youtube-nocookie\.com\/embed\/abcdefghijk\?/);
    expect(watchUrl('abcdefghijk')).toBe('https://www.youtube.com/watch?v=abcdefghijk');
    expect(isVideoId('abcdefghijk')).toBe(true);
    expect(isVideoId('too short')).toBe(false);
    expect(isVideoId('abc"><script>')).toBe(false);
  });
});

describe('shipped video data', () => {
  const read = <T,>(f: string) => JSON.parse(readFileSync(join(process.cwd(), 'src/data', f), 'utf8')) as T;
  const file = read<GothamVideoFile>('gotham-videos.json');
  const matches = read<Record<string, string[]>>('video-matches.json');
  const overrides = read<VideoOverrides>('video-overrides.json');
  const known = new Set(file.videos.map((x) => x.id));
  const openingIds = new Set(OPENING_SOURCES.map((o) => o.id));

  it('every video came from the API shape: id, title, date and thumbnail', () => {
    for (const x of file.videos) {
      expect(isVideoId(x.id)).toBe(true);
      expect(x.title.length).toBeGreaterThan(0);
      expect(x.thumbnail).toMatch(/^https:\/\//);
    }
  });

  it('every matched or pinned id exists in the fetched list, for a real opening', () => {
    for (const [oid, ids] of Object.entries({ ...matches, ...overrides.pin })) {
      expect(openingIds.has(oid), `unknown opening ${oid}`).toBe(true);
      for (const id of ids) expect(known.has(id), `${oid} references unknown video ${id}`).toBe(true);
    }
    for (const [oid, ids] of Object.entries(overrides.remove)) {
      expect(openingIds.has(oid)).toBe(true);
      void ids;
    }
  });
});
