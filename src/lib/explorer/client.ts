import { parseExplorer } from './parse';
import type { ExplorerData, ExplorerOutcome, ExplorerQuery } from './types';

export interface CacheEntry {
  key: string;
  data: ExplorerData;
  fetchedAt: number;
}

export interface CacheStore {
  get(key: string): Promise<CacheEntry | undefined>;
  set(entry: CacheEntry): Promise<void>;
}

export interface ClientOptions {
  fetchFn: typeof fetch;
  getToken: () => string | null;
  cache?: CacheStore;
  now?: () => number;
  sleep?: (ms: number) => Promise<void>;
  baseUrl?: string;
  /** Pause between network requests. The API asks clients to send one at a time and not too fast. */
  minIntervalMs?: number;
  /** How long a saved answer is trusted. Opening statistics change slowly. */
  ttlMs?: number;
  /** Wait after a 429 when the server does not say how long. */
  backoffMs?: number;
  timeoutMs?: number;
}

const DAY = 24 * 60 * 60 * 1000;
const epd = (fen: string) => fen.split(' ').slice(0, 4).join(' ');

export function cacheKey(q: ExplorerQuery): string {
  return `${epd(q.fen)}|${[...q.ratings].sort((a, b) => a - b).join(',')}|${[...q.speeds].sort().join(',')}`;
}

/**
 * Looks positions up in the Lichess opening explorer, politely: one request at a time with a pause between,
 * saved answers (memory, then IndexedDB) so a position is fetched once, a back-off after "too many requests",
 * and stale lookups can be cancelled while they wait their turn. It never invents data: every result is either
 * the API's numbers or a status that says why there are none.
 */
export class ExplorerClient {
  private readonly o: Required<Omit<ClientOptions, 'cache'>> & { cache?: CacheStore };
  private memory = new Map<string, CacheEntry>();
  private inflight = new Map<string, Promise<ExplorerOutcome>>();
  private chain: Promise<unknown> = Promise.resolve();
  private lastRequestAt = 0;
  private blockedUntil = 0;

  constructor(options: ClientOptions) {
    this.o = {
      now: () => Date.now(),
      sleep: (ms) => new Promise((r) => setTimeout(r, ms)),
      baseUrl: 'https://explorer.lichess.ovh/lichess',
      minIntervalMs: 1100,
      ttlMs: 7 * DAY,
      backoffMs: 65_000,
      timeoutMs: 10_000,
      ...options,
    };
  }

  /** Time (epoch ms) until which the API has asked us to wait, or 0. */
  get retryAt(): number {
    return this.blockedUntil > this.o.now() ? this.blockedUntil : 0;
  }

  async get(q: ExplorerQuery, opts: { signal?: AbortSignal; refresh?: boolean } = {}): Promise<ExplorerOutcome> {
    const key = cacheKey(q);
    const now = this.o.now();

    if (!opts.refresh) {
      const fresh = await this.fromCache(key, now);
      if (fresh) return { status: 'ok', data: fresh.data, fromCache: true, fetchedAt: fresh.fetchedAt };
    }
    if (!this.o.getToken()) return { status: 'no-token' };
    if (this.blockedUntil > now) return { status: 'rate-limited', retryAt: this.blockedUntil };

    const pending = this.inflight.get(key);
    if (pending && !opts.refresh) {
      const shared = await pending;
      // The request we joined may have been cancelled by its own caller; ours was not, so ask again.
      if (shared.status === 'cancelled' && !opts.signal?.aborted) return this.get(q, opts);
      return shared;
    }
    const run = this.enqueue(key, q, opts.signal).finally(() => this.inflight.delete(key));
    this.inflight.set(key, run);
    return run;
  }

  private async fromCache(key: string, now: number): Promise<CacheEntry | null> {
    let entry = this.memory.get(key);
    if (!entry && this.o.cache) {
      try {
        entry = await this.o.cache.get(key);
      } catch {
        entry = undefined;
      }
      if (entry) this.memory.set(key, entry);
    }
    return entry && now - entry.fetchedAt < this.o.ttlMs ? entry : null;
  }

  private enqueue(key: string, q: ExplorerQuery, signal?: AbortSignal): Promise<ExplorerOutcome> {
    const task = this.chain.then(() => this.request(key, q, signal));
    this.chain = task.catch(() => undefined);
    return task;
  }

  private async request(key: string, q: ExplorerQuery, signal?: AbortSignal): Promise<ExplorerOutcome> {
    if (signal?.aborted) return { status: 'cancelled' };
    const token = this.o.getToken();
    if (!token) return { status: 'no-token' };
    if (this.blockedUntil > this.o.now()) return { status: 'rate-limited', retryAt: this.blockedUntil };

    const wait = this.lastRequestAt + this.o.minIntervalMs - this.o.now();
    if (wait > 0) await this.o.sleep(wait);
    if (signal?.aborted) return { status: 'cancelled' };

    const url =
      `${this.o.baseUrl}?` +
      new URLSearchParams({
        variant: 'standard',
        fen: epd(q.fen),
        ratings: [...q.ratings].sort((a, b) => a - b).join(','),
        speeds: [...q.speeds].sort().join(','),
        moves: '12',
        topGames: '0',
        recentGames: '0',
      }).toString();

    this.lastRequestAt = this.o.now();
    const ctl = new AbortController();
    const timer = setTimeout(() => ctl.abort(), this.o.timeoutMs);
    const onAbort = () => ctl.abort();
    signal?.addEventListener('abort', onAbort);
    try {
      const res = await this.o.fetchFn(url, { headers: { Authorization: `Bearer ${token}`, Accept: 'application/json' }, signal: ctl.signal });
      if (res.status === 429) {
        const retryAfter = Number(res.headers.get('Retry-After'));
        const ms = Number.isFinite(retryAfter) && retryAfter > 0 ? retryAfter * 1000 : this.o.backoffMs;
        this.blockedUntil = this.o.now() + ms;
        return { status: 'rate-limited', retryAt: this.blockedUntil };
      }
      if (res.status === 401 || res.status === 403) return { status: 'unauthorized' };
      if (!res.ok) return { status: 'error', message: `The explorer answered with an error (HTTP ${res.status}).`, httpStatus: res.status };
      let json: unknown;
      try {
        json = await res.json();
      } catch {
        return { status: 'error', message: 'The explorer sent a reply that could not be read.' };
      }
      const data = parseExplorer(json);
      if (!data) return { status: 'error', message: 'The explorer sent a reply in an unexpected format.' };
      const entry = { key, data, fetchedAt: this.o.now() };
      this.memory.set(key, entry);
      try {
        await this.o.cache?.set(entry);
      } catch {
        /* the answer is still returned, it just will not be remembered */
      }
      return { status: 'ok', data, fromCache: false, fetchedAt: entry.fetchedAt };
    } catch (e) {
      if (signal?.aborted) return { status: 'cancelled' };
      if (ctl.signal.aborted) return { status: 'offline', message: 'The explorer took too long to answer.' };
      return { status: 'offline', message: e instanceof Error ? e.message : 'Could not reach the explorer.' };
    } finally {
      clearTimeout(timer);
      signal?.removeEventListener('abort', onAbort);
    }
  }
}
