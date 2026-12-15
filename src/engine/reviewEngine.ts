import { Chess } from 'chess.js';
import type { StoredPosition } from '@/lib/review/build';
import { EngineService, createStockfishWorker } from './EngineService';

let engine: EngineService | null = null;

/** A dedicated engine for game review so it never competes with live analysis or the bot. */
export function getReviewEngine(): EngineService {
  engine ??= new EngineService(createStockfishWorker);
  return engine;
}

export interface ReviewJob {
  cancelled: boolean;
}

/**
 * Analyse each position with MultiPV 2 at a fixed depth. Resolves null when cancelled.
 * Positions where the game is already over get no lines.
 */
export async function analyzePositions(
  fens: readonly string[],
  depth: number,
  onProgress: (done: number, total: number) => void,
  job: ReviewJob,
): Promise<StoredPosition[] | null> {
  const eng = getReviewEngine();
  const out: StoredPosition[] = [];
  for (let i = 0; i < fens.length; i++) {
    if (job.cancelled) {
      eng.cancel();
      return null;
    }
    const fen = fens[i]!;
    if (new Chess(fen).isGameOver()) {
      out.push({ lines: [] });
    } else {
      const res = await eng.search({ fen, multiPv: 2, limit: { depth } });
      if (res.cancelled || job.cancelled) return null;
      out.push({ lines: res.lines.map((l) => ({ kind: l.score.kind, value: l.score.value, pv: l.pv.slice(0, 5) })) });
    }
    onProgress(i + 1, fens.length);
  }
  return out;
}
