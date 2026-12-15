import type { Score } from '@/lib/review/winProbability';

export type { Score };

/** One principal variation from an `info` line. Scores are from WHITE's point of view. */
export interface PvLine {
  multipv: number;
  depth: number;
  seldepth?: number;
  score: Score;
  /** UCI moves, e.g. ['e2e4', 'e7e5']. */
  pv: string[];
  nodes?: number;
  nps?: number;
  timeMs?: number;
}

export interface SearchLimit {
  depth?: number;
  movetimeMs?: number;
  nodes?: number;
}

export interface EngineOptions {
  multiPv: number;
  skillLevel: number;
  limitStrength: boolean;
  uciElo: number;
  hashMb: number;
  threads: number;
}

export interface SearchRequest {
  fen: string;
  limit: SearchLimit;
  /** Defaults to 1. */
  multiPv?: number;
  /** Strength options applied for this search only (others fall back to full strength). */
  options?: Partial<Pick<EngineOptions, 'skillLevel' | 'limitStrength' | 'uciElo'>>;
  /** Called (throttled) with the best-known lines so far, sorted by multipv. */
  onInfo?: (lines: PvLine[]) => void;
}

export interface SearchResult {
  /** UCI best move, or null when the position has no legal moves. */
  bestMove: string | null;
  ponder?: string;
  /** Final lines, sorted by multipv. */
  lines: PvLine[];
  /** True when the search was stopped early by cancel() or superseded. */
  cancelled: boolean;
}

export interface SpinRange {
  default: number;
  min: number;
  max: number;
}

export interface EngineInfo {
  name: string;
  spin: Record<string, SpinRange>;
}

/** Minimal worker surface so tests can inject a fake. */
export interface WorkerLike {
  postMessage(message: string): void;
  terminate(): void;
  onmessage: ((event: { data: unknown }) => void) | null;
  onerror: ((event: { message?: string }) => void) | null;
}
