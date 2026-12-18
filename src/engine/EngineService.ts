import { parseBestMove, parseIdName, parseInfo, parseSpinOption, type Turn } from './uci';
import type { EngineInfo, EngineOptions, PvLine, SearchRequest, SearchResult, WorkerLike } from './types';

const DEFAULT_OPTIONS: EngineOptions = {
  multiPv: 1,
  skillLevel: 20,
  limitStrength: false,
  uciElo: 3190,
  hashMb: 16,
  threads: 1,
};

interface Active {
  req: SearchRequest;
  turn: Turn;
  lines: Map<number, PvLine>;
  cancelled: boolean;
  resolve: (r: SearchResult) => void;
  lastEmit: number;
  emitTimer: ReturnType<typeof setTimeout> | null;
}

interface Pending {
  req: SearchRequest;
  resolve: (r: SearchResult) => void;
  reject: (e: Error) => void;
}

export interface EngineServiceOptions {
  /** Minimum ms between onInfo callbacks. */
  infoIntervalMs?: number;
}

/**
 * Typed wrapper around a UCI engine running in a Web Worker.
 *
 *  - One search runs at a time. Starting a new search stops the running one (its promise resolves
 *    with cancelled = true) and the new `go` is only sent after the old `bestmove` arrives, so a
 *    stale result can never be attributed to a newer position.
 *  - If several searches are waiting, only the newest is kept; the rest resolve as cancelled.
 *  - Scores are normalised to White's point of view.
 */
export class EngineService {
  private worker: WorkerLike | null = null;
  private readonly makeWorker: () => WorkerLike;
  private readonly infoIntervalMs: number;
  private readonly waiters: ((line: string) => boolean)[] = [];
  private active: Active | null = null;
  private pending: Pending | null = null;
  private applied: Partial<EngineOptions> = {};
  private initPromise: Promise<EngineInfo> | null = null;
  private info: EngineInfo = { name: 'unknown', spin: {} };

  constructor(makeWorker: () => WorkerLike, opts: EngineServiceOptions = {}) {
    this.makeWorker = makeWorker;
    this.infoIntervalMs = opts.infoIntervalMs ?? 100;
  }

  get engineInfo(): EngineInfo {
    return this.info;
  }

  /** Start the worker and read the engine's identity and option ranges. Safe to call repeatedly. */
  init(): Promise<EngineInfo> {
    this.initPromise ??= this.doInit().catch((e: unknown) => {
      // Let a later call try again (for example after the network comes back).
      this.initPromise = null;
      throw e;
    });
    return this.initPromise;
  }

  private async doInit(): Promise<EngineInfo> {
    const worker = this.makeWorker();
    this.worker = worker;
    worker.onmessage = (e) => {
      if (typeof e.data === 'string') for (const line of e.data.split('\n')) this.onLine(line.trim());
    };
    let failInit: (e: Error) => void = () => undefined;
    const startFailed = new Promise<never>((_, reject) => {
      failInit = reject;
    });
    startFailed.catch(() => undefined); // handled by the race below; avoids an unhandled rejection once started
    worker.onerror = (e) => {
      const err = new Error(e.message ? e.message : 'The engine could not be loaded');
      failInit(err);
      this.failAll(err);
    };

    const info: EngineInfo = { name: 'unknown', spin: {} };
    const collect = (line: string) => {
      const name = parseIdName(line);
      if (name) info.name = name;
      const spin = parseSpinOption(line);
      if (spin) info.spin[spin[0]] = spin[1];
      return false;
    };
    this.waiters.push(collect);
    this.send('uci');
    let timer: ReturnType<typeof setTimeout> | undefined;
    const tooSlow = new Promise<never>((_, reject) => {
      timer = setTimeout(() => reject(new Error('The engine did not start in time')), 20_000);
    });
    try {
      await Promise.race([this.waitFor((l) => l === 'uciok'), startFailed, tooSlow]);
    } finally {
      clearTimeout(timer);
    }
    this.waiters.splice(this.waiters.indexOf(collect), 1);
    this.info = info;
    await this.sync();
    return info;
  }

  private send(cmd: string): void {
    this.worker?.postMessage(cmd);
  }

  private waitFor(match: (line: string) => boolean): Promise<void> {
    return new Promise((resolve) => {
      const w = (line: string) => {
        if (match(line)) {
          resolve();
          return true;
        }
        return false;
      };
      this.waiters.push(w);
    });
  }

  private async sync(): Promise<void> {
    const ready = this.waitFor((l) => l === 'readyok');
    this.send('isready');
    await ready;
  }

  private onLine(line: string): void {
    if (!line) return;
    // Waiters first (init handshake); collectors return false and stay registered.
    for (let i = 0; i < this.waiters.length; i++) {
      const w = this.waiters[i]!;
      if (w(line)) {
        this.waiters.splice(i, 1);
        i--;
      }
    }
    const a = this.active;
    if (!a) return;
    const best = parseBestMove(line);
    if (best) {
      this.finish(a, best.move, best.ponder);
      return;
    }
    const pv = parseInfo(line, a.turn);
    if (pv) {
      const prev = a.lines.get(pv.multipv);
      if (!prev || pv.depth >= prev.depth) a.lines.set(pv.multipv, pv);
      this.scheduleEmit(a);
    }
  }

  private sortedLines(a: Active): PvLine[] {
    return [...a.lines.values()].sort((x, y) => x.multipv - y.multipv);
  }

  private scheduleEmit(a: Active): void {
    if (!a.req.onInfo || a.cancelled || a.emitTimer) return;
    const wait = Math.max(0, a.lastEmit + this.infoIntervalMs - Date.now());
    a.emitTimer = setTimeout(() => {
      a.emitTimer = null;
      if (this.active !== a || a.cancelled) return;
      a.lastEmit = Date.now();
      a.req.onInfo?.(this.sortedLines(a));
    }, wait);
  }

  private finish(a: Active, move: string | null, ponder?: string): void {
    if (a.emitTimer) clearTimeout(a.emitTimer);
    this.active = null;
    const lines = this.sortedLines(a);
    if (!a.cancelled) a.req.onInfo?.(lines);
    a.resolve({ bestMove: move, ponder, lines, cancelled: a.cancelled });
    this.startPending();
  }

  private failAll(err: Error): void {
    if (this.pending) {
      this.pending.reject(err);
      this.pending = null;
    }
    if (this.active) {
      const a = this.active;
      this.active = null;
      a.resolve({ bestMove: null, lines: this.sortedLines(a), cancelled: true });
    }
  }

  private startPending(): void {
    const p = this.pending;
    if (!p || this.active) return;
    this.pending = null;
    void this.run(p);
  }

  private async setOptions(opts: Partial<EngineOptions>): Promise<void> {
    const spin = this.info.spin;
    const clamp = (name: string, v: number) => {
      const r = spin[name];
      return r ? Math.max(r.min, Math.min(r.max, Math.round(v))) : Math.round(v);
    };
    const wanted: [keyof EngineOptions, string, string][] = [];
    const full = { ...DEFAULT_OPTIONS, ...opts };
    const push = (key: keyof EngineOptions, name: string, value: string) => {
      if (this.applied[key] !== (full[key] as never)) wanted.push([key, name, value]);
    };
    push('multiPv', 'MultiPV', String(clamp('MultiPV', full.multiPv)));
    push('skillLevel', 'Skill Level', String(clamp('Skill Level', full.skillLevel)));
    push('limitStrength', 'UCI_LimitStrength', String(full.limitStrength));
    if (full.limitStrength) push('uciElo', 'UCI_Elo', String(clamp('UCI_Elo', full.uciElo)));
    if (wanted.length === 0) return;
    for (const [key, name, value] of wanted) {
      this.send(`setoption name ${name} value ${value}`);
      (this.applied as Record<string, unknown>)[key] = full[key];
    }
    await this.sync();
  }

  private async run(p: Pending): Promise<void> {
    const { req } = p;
    const turn = (req.fen.split(' ')[1] ?? 'w') as Turn;
    const a: Active = {
      req,
      turn,
      lines: new Map(),
      cancelled: false,
      resolve: p.resolve,
      lastEmit: 0,
      emitTimer: null,
    };
    this.active = a;
    try {
      await this.setOptions({ multiPv: req.multiPv ?? 1, ...req.options });
      if (a.cancelled) {
        // Cancelled while we were applying options; no `go` was sent so nothing will answer.
        this.active = null;
        a.resolve({ bestMove: null, lines: [], cancelled: true });
        this.startPending();
        return;
      }
      this.send(`position fen ${req.fen}`);
      const l = req.limit;
      const parts = ['go'];
      if (l.depth !== undefined) parts.push('depth', String(l.depth));
      if (l.movetimeMs !== undefined) parts.push('movetime', String(l.movetimeMs));
      if (l.nodes !== undefined) parts.push('nodes', String(l.nodes));
      if (parts.length === 1) parts.push('depth', '18');
      this.send(parts.join(' '));
    } catch (e) {
      this.active = null;
      p.reject(e instanceof Error ? e : new Error(String(e)));
    }
  }

  /** Run a search. Resolves when the engine reports `bestmove` (or the search is cancelled). */
  async search(req: SearchRequest): Promise<SearchResult> {
    await this.init();
    return new Promise<SearchResult>((resolve, reject) => {
      if (this.pending) this.pending.resolve({ bestMove: null, lines: [], cancelled: true });
      this.pending = { req, resolve, reject };
      if (this.active) this.stopActive();
      else this.startPending();
    });
  }

  private stopActive(): void {
    const a = this.active;
    if (!a || a.cancelled) return;
    a.cancelled = true;
    if (a.emitTimer) clearTimeout(a.emitTimer);
    this.send('stop');
  }

  /** Stop whatever is running or waiting. */
  cancel(): void {
    if (this.pending) {
      this.pending.resolve({ bestMove: null, lines: [], cancelled: true });
      this.pending = null;
    }
    this.stopActive();
  }

  newGame(): void {
    this.cancel();
    this.send('ucinewgame');
    this.send('isready');
  }

  dispose(): void {
    this.cancel();
    this.worker?.terminate();
    this.worker = null;
    this.initPromise = null;
  }
}

/** Real worker factory for the browser. */
export function createStockfishWorker(): WorkerLike {
  return new Worker(`${import.meta.env.BASE_URL}engine/stockfish-lite-single.js`) as unknown as WorkerLike;
}

let shared: EngineService | null = null;
/** App-wide engine for live analysis. Other consumers (bots, review) should create their own. */
export function getAnalysisEngine(): EngineService {
  shared ??= new EngineService(createStockfishWorker);
  return shared;
}
