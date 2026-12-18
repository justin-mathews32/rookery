import { Chess } from 'chess.js';
import { EngineService, createStockfishWorker } from './EngineService';
import type { PvLine } from './types';

/** Search caps that keep Explore quick: whichever limit is reached first ends the search. */
export const EXPLORE_LIMIT = { depth: 14, movetimeMs: 1500 } as const;
/** A lighter cap for judging several popular replies in a row. */
export const QUICK_LIMIT = { depth: 12, movetimeMs: 700 } as const;

let engine: EngineService | null = null;
/** A dedicated engine for Explore (its own worker), so it never competes with the analysis board or the bots. */
export function getExploreEngine(): EngineService {
  engine ??= new EngineService(createStockfishWorker);
  return engine;
}

const CACHE_MAX = 300;
const cache = new Map<string, PvLine[]>();
let chain: Promise<unknown> = Promise.resolve();

const epd = (fen: string) => fen.split(' ').slice(0, 4).join(' ');

/** Remembers the answer for a position so stepping back and forth never searches twice. */
function remember(key: string, lines: PvLine[]) {
  cache.set(key, lines);
  if (cache.size > CACHE_MAX) cache.delete(cache.keys().next().value as string);
}

export function clearExploreCache(): void {
  cache.clear();
}

export interface Analysis {
  lines: PvLine[];
  /** Depth reached by the best line. */
  depth: number;
}

/**
 * Stockfish's top `multiPv` moves for a position, searched in the worker with the caps above. Searches run one
 * at a time; aborting the signal stops a search in progress. Resolves null when aborted, and `lines: []` for a
 * position that is already over. Scores are from White's point of view.
 */
export function analyzePosition(
  fen: string,
  multiPv: number,
  signal?: AbortSignal,
  limit: { depth: number; movetimeMs: number } = EXPLORE_LIMIT,
): Promise<Analysis | null> {
  const key = `${epd(fen)}|${multiPv}|${limit.depth}`;
  const hit = cache.get(key);
  if (hit) return Promise.resolve({ lines: hit, depth: hit[0]?.depth ?? 0 });

  const run = async (): Promise<Analysis | null> => {
    if (signal?.aborted) return null;
    if (new Chess(fen).isGameOver()) return { lines: [], depth: 0 };
    const eng = getExploreEngine();
    const stop = () => eng.cancel();
    signal?.addEventListener('abort', stop);
    try {
      const res = await eng.search({ fen, multiPv, limit });
      if (res.cancelled || signal?.aborted) return null;
      remember(key, res.lines);
      return { lines: res.lines, depth: res.lines[0]?.depth ?? 0 };
    } finally {
      signal?.removeEventListener('abort', stop);
    }
  };
  const task = chain.then(run);
  chain = task.catch(() => undefined);
  return task;
}
