import { Chess } from 'chess.js';
import { moveEffects } from '@/lib/chess/moveEffects';
import type { PvLine } from '@/engine/types';
import { scoreToWinPercent, type Score } from '@/lib/review/winProbability';
import { scoreText, uciToSan } from './explain';
import type { ReplyMove } from './replies';

export interface Suggestion {
  san: string;
  uci: string;
  /** Engine score, White's point of view. Null when the engine has not looked at this move. */
  score: Score | null;
  /** The mover's winning chance after the move (0..100), when the engine has looked at it. */
  win: number | null;
  /** The continuation as SAN, starting with this move. */
  line: string[];
  /** What the move concretely does (computed from the position). */
  effects: string[];
}

export interface Recommendation {
  engine: Suggestion | null;
  /** The most played move at the chosen rating, when the explorer has data. */
  popular: (Suggestion & { share: number; games: number; rank: number }) | null;
  /** Other strong moves the engine found, after its top choice. */
  alternatives: Suggestion[];
  /** Win-probability points the popular move gives up compared with the engine's choice, when known. */
  popularCost: number | null;
  sameMove: boolean;
}

const winFor = (score: Score, mover: 'white' | 'black'): number => {
  const w = scoreToWinPercent(score);
  return mover === 'white' ? w : 100 - w;
};

function lineSans(fen: string, pv: readonly string[]): string[] {
  const out: string[] = [];
  let f = fen;
  for (const u of pv.slice(0, 5)) {
    const san = uciToSan(f, u);
    if (!san) break;
    out.push(san);
    try {
      const c = new Chess(f);
      c.move(san);
      f = c.fen();
    } catch {
      break;
    }
  }
  return out;
}

function suggestion(
  fen: string,
  mover: 'white' | 'black',
  uci: string,
  line: PvLine | null,
): Suggestion | null {
  const san = uciToSan(fen, uci);
  if (!san) return null;
  return {
    san,
    uci,
    score: line ? line.score : null,
    win: line ? winFor(line.score, mover) : null,
    line: line ? lineSans(fen, line.pv) : [san],
    effects: moveEffects(fen, san).slice(0, 3),
  };
}

/**
 * Stockfish's best move next to the most played move at the chosen rating. `popularEval` is the engine's score
 * for the position after the popular move, used only when the popular move is not already in the engine's lines.
 */
export function recommend(
  fen: string,
  engineLines: readonly PvLine[],
  replies: readonly ReplyMove[] | null,
  popularEval: Score | null,
): Recommendation {
  const mover: 'white' | 'black' = fen.split(' ')[1] === 'b' ? 'black' : 'white';
  const top = engineLines[0];
  const engine = top?.pv[0] ? suggestion(fen, mover, top.pv[0], top) : null;
  const alternatives = engineLines
    .slice(1)
    .map((l) => (l.pv[0] ? suggestion(fen, mover, l.pv[0], l) : null))
    .filter((s): s is Suggestion => !!s);

  let popular: Recommendation['popular'] = null;
  let popularCost: number | null = null;
  const first = replies?.[0];
  if (first) {
    const inLines = engineLines.find((l) => l.pv[0] === first.uci);
    const score = inLines?.score ?? popularEval;
    const base = suggestion(
      fen,
      mover,
      first.uci,
      inLines ??
        (popularEval ? ({ score: popularEval, pv: [first.uci], multipv: 1, depth: 0 } as PvLine) : null),
    );
    if (base) {
      popular = {
        ...base,
        score,
        win: score ? winFor(score, mover) : null,
        share: first.share,
        games: first.games,
        rank: 1,
      };
      if (engine?.win != null && popular.win != null) popularCost = Math.max(0, engine.win - popular.win);
    }
  }
  return {
    engine,
    popular,
    alternatives,
    popularCost,
    sameMove: !!engine && !!popular && engine.uci === popular.uci,
  };
}

export { scoreText };
