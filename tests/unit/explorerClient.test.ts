import { describe, expect, it } from 'vitest';
import { ExplorerClient, cacheKey, type CacheEntry, type CacheStore } from '@/lib/explorer/client';
import { parseExplorer } from '@/lib/explorer/parse';
import { getBand, RATING_BANDS } from '@/lib/explorer/bands';
import type { ExplorerQuery } from '@/lib/explorer/types';

const START = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
const AFTER_E4 = 'rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq e3 0 1';
const q = (fen = START): ExplorerQuery => ({ fen, ratings: [1200, 1000], speeds: ['rapid', 'blitz'] });

const body = {
  white: 60,
  draws: 10,
  black: 30,
  opening: { eco: 'B00', name: "King's Pawn Game" },
  moves: [
    { uci: 'd7d5', san: 'd5', averageRating: 1100, white: 10, draws: 5, black: 5, opening: { eco: 'B01', name: 'Scandinavian Defense' } },
    { uci: 'e7e5', san: 'e5', averageRating: 1120, white: 40, draws: 3, black: 37 },
    { uci: 'a7a6', san: 'a6', white: 0, draws: 0, black: 0 }, // never played: dropped
    { san: 'broken' }, // malformed: dropped
  ],
};

function reply(status: number, json: unknown, headers: Record<string, string> = {}) {
  return new Response(typeof json === 'string' ? json : JSON.stringify(json), { status, headers });
}

function setup(over: { token?: string | null; responses?: (() => Response | Promise<Response>)[]; cache?: CacheStore } = {}) {
  let t = 1_000_000;
  const sleeps: number[] = [];
  const calls: { url: string; init?: RequestInit }[] = [];
  const queue = [...(over.responses ?? [])];
  const store = new Map<string, CacheEntry>();
  const cache: CacheStore = over.cache ?? {
    get: async (k) => store.get(k),
    set: async (e) => void store.set(e.key, e),
  };
  const client = new ExplorerClient({
    fetchFn: (async (url: string, init?: RequestInit) => {
      calls.push({ url, init });
      const next = queue.shift() ?? (() => reply(200, body));
      return next();
    }) as unknown as typeof fetch,
    getToken: () => (over.token === undefined ? 'lip_testtoken123' : over.token),
    cache,
    now: () => t,
    sleep: async (ms) => {
      sleeps.push(ms);
      t += ms;
    },
  });
  return { client, calls, sleeps, store, advance: (ms: number) => void (t += ms), time: () => t };
}

describe('parseExplorer', () => {
  it('reads counts, computes shares from them, and drops moves that were never played or are malformed', () => {
    const d = parseExplorer(body)!;
    expect(d.total).toBe(100);
    expect(d.moves.map((m) => m.san)).toEqual(['e5', 'd5']); // most played first
    expect(d.movesTotal).toBe(100);
    expect(d.moves[0]!.share).toBeCloseTo(0.8);
    expect(d.moves[1]!.share).toBeCloseTo(0.2);
    expect(d.moves[1]!.opening).toEqual({ eco: 'B01', name: 'Scandinavian Defense' });
    expect(d.moves[0]!.averageRating).toBe(1120);
    expect(d.opening?.name).toBe("King's Pawn Game");
  });
  it('treats a body that is not an explorer reply as unreadable, not as "no games"', () => {
    expect(parseExplorer(null)).toBeNull();
    expect(parseExplorer({ error: 'x' })).toBeNull();
    expect(parseExplorer({ moves: 'nope' })).toBeNull();
    expect(parseExplorer({ white: 0, draws: 0, black: 0, moves: [] })!.moves).toEqual([]);
  });
  it('keeps at most the requested number of moves', () => {
    const many = { white: 1, draws: 0, black: 0, moves: Array.from({ length: 20 }, (_, i) => ({ uci: `a2a${i}`, san: `m${i}`, white: 20 - i, draws: 0, black: 0 })) };
    expect(parseExplorer(many, 5)!.moves).toHaveLength(5);
  });
});

describe('rating bands', () => {
  it('the default band matches the data that ships with the site', () => {
    expect(getBand('club').ratings).toEqual([1000, 1200]);
    expect(getBand('nonsense').id).toBe('club');
    expect(RATING_BANDS.map((b) => b.id)).toContain('all');
  });
});

describe('ExplorerClient', () => {
  it('sends the token, the position without move counters, sorted ratings and speeds', async () => {
    const { client, calls } = setup();
    const r = await client.get(q());
    expect(r.status).toBe('ok');
    expect(calls).toHaveLength(1);
    const u = new URL(calls[0]!.url);
    expect(u.searchParams.get('fen')).toBe('rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq -');
    expect(u.searchParams.get('ratings')).toBe('1000,1200');
    expect(u.searchParams.get('speeds')).toBe('blitz,rapid');
    expect(u.searchParams.get('topGames')).toBe('0');
    expect((calls[0]!.init!.headers as Record<string, string>).Authorization).toBe('Bearer lip_testtoken123');
  });

  it('without a token it says so and makes no request', async () => {
    const { client, calls } = setup({ token: null });
    expect(await client.get(q())).toEqual({ status: 'no-token' });
    expect(calls).toHaveLength(0);
  });

  it('remembers answers: the second lookup is free, and saved answers still work without a token', async () => {
    const t = setup();
    await t.client.get(q());
    const again = await t.client.get(q());
    expect(again.status === 'ok' && again.fromCache).toBe(true);
    expect(t.calls).toHaveLength(1);
    // A fresh client (a reload) with the same saved cache and no token still has the numbers.
    const reloaded = new ExplorerClient({
      fetchFn: (async () => {
        throw new Error('should not be called');
      }) as unknown as typeof fetch,
      getToken: () => null,
      cache: { get: async (k) => t.store.get(k), set: async () => undefined },
      now: t.time,
    });
    const r = await reloaded.get(q());
    expect(r.status === 'ok' && r.data.moves.length).toBe(2);
  });

  it('asks again once an answer is older than its time limit', async () => {
    const t = setup();
    await t.client.get(q());
    t.advance(8 * 24 * 60 * 60 * 1000);
    await t.client.get(q());
    expect(t.calls).toHaveLength(2);
  });

  it('shares one request between identical lookups made at the same time', async () => {
    const t = setup();
    const [a, b] = await Promise.all([t.client.get(q()), t.client.get(q())]);
    expect(a.status).toBe('ok');
    expect(b.status).toBe('ok');
    expect(t.calls).toHaveLength(1);
  });

  it('sends requests one at a time with a pause between them', async () => {
    const t = setup();
    await Promise.all([t.client.get(q(START)), t.client.get(q(AFTER_E4))]);
    expect(t.calls).toHaveLength(2);
    expect(t.sleeps.length).toBeGreaterThanOrEqual(1);
    expect(Math.max(...t.sleeps)).toBeGreaterThanOrEqual(1000);
  });

  it('a 429 pauses all requests until the time the server gave (or the default back-off)', async () => {
    const t = setup({ responses: [() => reply(429, '', { 'Retry-After': '30' })] });
    const first = await t.client.get(q(START));
    expect(first.status).toBe('rate-limited');
    expect(first.status === 'rate-limited' && first.retryAt - t.time()).toBe(30_000);
    const blocked = await t.client.get(q(AFTER_E4)); // not sent
    expect(blocked.status).toBe('rate-limited');
    expect(t.calls).toHaveLength(1);
    t.advance(31_000);
    expect((await t.client.get(q(AFTER_E4))).status).toBe('ok');
    expect(t.calls).toHaveLength(2);
  });

  it('a 429 without Retry-After backs off for about a minute', async () => {
    const t = setup({ responses: [() => reply(429, '')] });
    const r = await t.client.get(q());
    expect(r.status === 'rate-limited' && r.retryAt - t.time()).toBe(65_000);
  });

  it('reports a rejected token, a server error, an unreadable reply and a network failure as such', async () => {
    expect((await setup({ responses: [() => reply(401, '')] }).client.get(q())).status).toBe('unauthorized');
    const e = await setup({ responses: [() => reply(500, '')] }).client.get(q());
    expect(e.status === 'error' && e.httpStatus).toBe(500);
    expect((await setup({ responses: [() => reply(200, 'not json')] }).client.get(q())).status).toBe('error');
    expect((await setup({ responses: [() => reply(200, { hello: 1 })] }).client.get(q())).status).toBe('error');
    const off = await setup({
      responses: [
        () => {
          throw new TypeError('Failed to fetch');
        },
      ],
    }).client.get(q());
    expect(off.status).toBe('offline');
  });

  it('never saves a failed lookup', async () => {
    const t = setup({ responses: [() => reply(500, '')] });
    await t.client.get(q());
    expect(t.store.size).toBe(0);
    expect((await t.client.get(q())).status).toBe('ok'); // retried, not served from a bad answer
  });

  it('drops a lookup that is cancelled while it waits its turn', async () => {
    const t = setup();
    const ctl = new AbortController();
    const first = t.client.get(q(START));
    const second = t.client.get(q(AFTER_E4), { signal: ctl.signal });
    ctl.abort();
    expect((await first).status).toBe('ok');
    expect((await second).status).toBe('cancelled');
    expect(t.calls).toHaveLength(1);
  });

  it('a lookup that joins a request cancelled by someone else is simply asked again', async () => {
    const t = setup();
    const ctl = new AbortController();
    const first = t.client.get(q(START)); // takes the network slot
    const cancelled = t.client.get(q(AFTER_E4), { signal: ctl.signal });
    const joiner = t.client.get(q(AFTER_E4)); // shares the request that is about to be cancelled
    ctl.abort();
    expect((await first).status).toBe('ok');
    expect((await cancelled).status).toBe('cancelled');
    expect((await joiner).status).toBe('ok');
    expect(t.calls).toHaveLength(2);
  });

  it('refresh skips the saved answer', async () => {
    const t = setup();
    await t.client.get(q());
    await t.client.get(q(), { refresh: true });
    expect(t.calls).toHaveLength(2);
  });

  it('builds the same key whatever order ratings and speeds are given in, and ignores move counters', () => {
    expect(cacheKey({ fen: START, ratings: [1200, 1000], speeds: ['rapid', 'blitz'] })).toBe(
      cacheKey({ fen: START.replace('0 1', '5 9'), ratings: [1000, 1200], speeds: ['blitz', 'rapid'] }),
    );
  });
});
