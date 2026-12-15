import { Chess } from 'chess.js';
import { PIECE_VALUES } from '../chess/material';
import { scoreToWinPercent, type Score } from './winProbability';

/**
 * Move classification, in one place.
 *
 * Inputs for each move: the engine's top lines BEFORE the move (MultiPV >= 2 where possible) and
 * the evaluation of the position AFTER it. Win-probability drops are measured from the mover's
 * point of view. chess.com's Brilliant/Great/Miss rules are proprietary; these are documented
 * approximations that you can tune with the constants below.
 */
export type Classification =
  | 'brilliant' | 'great' | 'best' | 'excellent' | 'good' | 'book' | 'inaccuracy' | 'mistake' | 'miss' | 'blunder';

export const T = {
  excellent: 2, // drop < 2  -> Excellent
  good: 5, // drop < 5  -> Good
  inaccuracy: 10, // 5..10     -> Inaccuracy
  mistake: 20, // 10..20    -> Mistake, >20 Blunder
  greatGap: 15, // best vs second-best win-prob gap that makes a move "the only move"
  brilliantMaxDrop: 2, // a brilliant move is best or within this of best
  alreadyWinning: 85, // no Brilliant when you were already this winning
  stillLosing: 35, // no Brilliant when you end up this badly off
  sacrificeMaterial: 2, // points of material given up for a sacrifice
  missOpponentSwing: 10, // opponent's previous move lost at least this much
  missMinWinBest: 60, // and the best move would have kept you at least this well off
} as const;

export interface EngineLine {
  score: Score; // White's point of view
  pv: string[]; // UCI
}

export interface MoveInput {
  ply: number; // 1-based
  mover: 'white' | 'black';
  fenBefore: string;
  playedUci: string;
  /** Lines for the position before the move, best first (multipv order). */
  before: EngineLine[];
  /** Best line of the position after the move (White POV); null when the game ended. */
  after: EngineLine | null;
  /** The result when the move ended the game (checkmate / stalemate), for scoring the end. */
  terminal?: 'mate' | 'draw';
  /** True while every move so far has been a book move and this position is in the opening catalog. */
  isBook: boolean;
  /** Win-prob loss of the opponent's previous move (mover's view of their drop), if any. */
  opponentPrevDrop: number | null;
}

export interface MoveAnalysis {
  ply: number;
  classification: Classification;
  /** Win chance (0..100) for the mover if they had played the best move. */
  winBest: number;
  /** Win chance (0..100) for the mover after the move actually played. */
  winPlayed: number;
  /** Win-probability points lost (>= 0). */
  drop: number;
  bestUci: string | null;
  /** White's win chance after the move, for graphs. */
  whiteWinAfter: number;
  sacrifice: boolean;
}

const povWin = (score: Score, mover: 'white' | 'black'): number => {
  const w = scoreToWinPercent(score);
  return mover === 'white' ? w : 100 - w;
};

export function materialFor(fen: string, color: 'w' | 'b'): number {
  const board = fen.split(' ')[0] ?? '';
  let sum = 0;
  for (const ch of board) {
    const lower = ch.toLowerCase();
    if (!(lower in PIECE_VALUES)) continue;
    const isWhite = ch !== lower;
    if (isWhite === (color === 'w')) sum += PIECE_VALUES[lower as keyof typeof PIECE_VALUES];
  }
  return sum;
}

/**
 * Did this move give up material that is not simply won back in the engine's own continuation?
 * Plays the move, then up to three more plies of the engine's best line, and compares the movers'
 * material balance before and after.
 */
export function isSacrifice(fenBefore: string, playedUci: string, continuation: readonly string[]): boolean {
  try {
    const chess = new Chess(fenBefore);
    const me = chess.turn();
    const opp = me === 'w' ? 'b' : 'w';
    const before = materialFor(fenBefore, me) - materialFor(fenBefore, opp);
    chess.move({ from: playedUci.slice(0, 2), to: playedUci.slice(2, 4), promotion: playedUci[4] });
    for (const u of continuation.slice(0, 3)) {
      try {
        chess.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] });
      } catch {
        break;
      }
    }
    const afterFen = chess.fen();
    const afterBalance = materialFor(afterFen, me) - materialFor(afterFen, opp);
    return before - afterBalance >= T.sacrificeMaterial;
  } catch {
    return false;
  }
}

export function classifyMove(m: MoveInput): MoveAnalysis {
  const best = m.before[0];
  const second = m.before[1];
  const bestUci = best?.pv[0] ?? null;

  const winBest = best ? povWin(best.score, m.mover) : 50;
  const playedLine = m.before.find((l) => l.pv[0] === m.playedUci);
  let winPlayed: number;
  if (m.terminal === 'mate') winPlayed = 100;
  else if (m.terminal === 'draw') winPlayed = 50;
  else if (m.playedUci === bestUci) winPlayed = winBest;
  else if (playedLine) winPlayed = povWin(playedLine.score, m.mover); // same-depth comparison
  else if (m.after) winPlayed = povWin(m.after.score, m.mover);
  else winPlayed = winBest;
  winPlayed = Math.min(winPlayed, winBest); // never better than the engine's best
  const drop = Math.max(0, winBest - winPlayed);

  const whiteWinAfter = m.mover === 'white' ? winPlayed : 100 - winPlayed;
  const isBest = m.playedUci === bestUci || m.terminal === 'mate';

  const sacrifice =
    isBest || drop <= T.brilliantMaxDrop ? isSacrifice(m.fenBefore, m.playedUci, m.after?.pv ?? []) : false;

  let classification: Classification;
  if (m.isBook) classification = 'book';
  else if (sacrifice && drop <= T.brilliantMaxDrop && winBest < T.alreadyWinning && winPlayed >= T.stillLosing) classification = 'brilliant';
  else if (isBest && second && winBest - povWin(second.score, m.mover) >= T.greatGap) classification = 'great';
  else if (isBest) classification = 'best';
  else if (drop < T.excellent) classification = 'excellent';
  else if (drop < T.good) classification = 'good';
  else if (drop < T.inaccuracy) classification = 'inaccuracy';
  else if (drop < T.mistake) classification = 'mistake';
  else classification = 'blunder';

  // Miss: the opponent just slipped and this move did not take advantage of it.
  if (
    (classification === 'good' || classification === 'inaccuracy' || classification === 'mistake') &&
    drop >= 5 &&
    m.opponentPrevDrop !== null && m.opponentPrevDrop >= T.missOpponentSwing &&
    winBest >= T.missMinWinBest
  ) {
    classification = 'miss';
  }

  return { ply: m.ply, classification, winBest, winPlayed, drop, bestUci, whiteWinAfter, sacrifice };
}

export const CLASSIFICATION_ORDER: readonly Classification[] = [
  'brilliant', 'great', 'best', 'excellent', 'good', 'book', 'inaccuracy', 'mistake', 'miss', 'blunder',
];

export function countClassifications(moves: readonly MoveAnalysis[], player: 'white' | 'black'): Record<Classification, number> {
  const out = Object.fromEntries(CLASSIFICATION_ORDER.map((c) => [c, 0])) as Record<Classification, number>;
  moves.forEach((m) => {
    if ((m.ply % 2 === 1) === (player === 'white')) out[m.classification]++;
  });
  return out;
}
