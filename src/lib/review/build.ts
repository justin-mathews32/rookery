import { Chess } from 'chess.js';
import type { MoveRecord } from '@/lib/chess/moves';
import { gameAccuracy } from './accuracy';
import { CLASSIFICATION_ORDER, classifyMove, countClassifications, type Classification, type EngineLine, type MoveAnalysis } from './classify';
import { scoreToWinPercent } from './winProbability';

export interface StoredLine {
  kind: 'cp' | 'mate';
  value: number;
  /** UCI moves (first few). */
  pv: string[];
}
export interface StoredPosition {
  /** Engine lines for the position, best first. Empty when the game was already over. */
  lines: StoredLine[];
}

export interface GameReview {
  depth: number;
  moves: MoveAnalysis[];
  /** White's win chance (0..100) at every position, index 0 = the start. */
  whiteWin: number[];
  positions: StoredPosition[];
  accuracy: { white: number | null; black: number | null };
  counts: { white: Record<Classification, number>; black: Record<Classification, number> };
  /** Plies worth looking at first, in game order. */
  keyMoments: number[];
}

const toEngineLine = (l: StoredLine): EngineLine => ({ score: { kind: l.kind, value: l.value }, pv: l.pv });
const epdOf = (fen: string) => fen.split(' ').slice(0, 4).join(' ');

export const KEY_KINDS: readonly Classification[] = ['brilliant', 'great', 'mistake', 'miss', 'blunder'];

/**
 * Turn raw engine output for every position into move classifications, accuracy and key moments.
 * `positions` has one entry per position (moves.length + 1 of them).
 */
export function buildReview(input: {
  moves: readonly MoveRecord[];
  positions: readonly StoredPosition[];
  bookEpds: ReadonlySet<string> | null;
  depth: number;
}): GameReview {
  const { moves, positions, bookEpds, depth } = input;
  const analyses: MoveAnalysis[] = [];
  let inBook = bookEpds !== null;

  moves.forEach((m, i) => {
    const mover = m.color === 'w' ? 'white' : 'black';
    const before = (positions[i]?.lines ?? []).map(toEngineLine);
    const afterPos = positions[i + 1]?.lines ?? [];
    const after = afterPos[0] ? toEngineLine(afterPos[0]) : null;
    const end = new Chess(m.fenAfter);
    const terminal = end.isCheckmate() ? 'mate' : end.isGameOver() ? 'draw' : undefined;
    if (inBook && !(bookEpds!.has(epdOf(m.fenAfter)))) inBook = false;
    const prev = analyses[i - 1];
    analyses.push(
      classifyMove({
        ply: i + 1,
        mover,
        fenBefore: m.fenBefore,
        playedUci: m.uci,
        before,
        after,
        terminal,
        isBook: inBook,
        opponentPrevDrop: prev ? prev.drop : null,
      }),
    );
  });

  const whiteWin = positions.map((p, i) => {
    const l = p.lines[0];
    if (l) return scoreToWinPercent({ kind: l.kind, value: l.value });
    // game over here: mate (the side that just moved won) or a draw
    const last = moves[i - 1];
    if (last && new Chess(last.fenAfter).isCheckmate()) return last.color === 'w' ? 100 : 0;
    return 50;
  });

  const swing = (a: MoveAnalysis) => Math.abs((whiteWin[a.ply] ?? 50) - (whiteWin[a.ply - 1] ?? 50));
  const key = analyses
    .filter((a) => KEY_KINDS.includes(a.classification))
    .sort((a, b) => (['brilliant', 'great'].includes(b.classification) ? 100 : swing(b)) - (['brilliant', 'great'].includes(a.classification) ? 100 : swing(a)))
    .slice(0, 8)
    .map((a) => a.ply)
    .sort((a, b) => a - b);

  return {
    depth,
    moves: analyses,
    whiteWin,
    positions: [...positions],
    accuracy: { white: gameAccuracy(whiteWin, 'white'), black: gameAccuracy(whiteWin, 'black') },
    counts: { white: countClassifications(analyses, 'white'), black: countClassifications(analyses, 'black') },
    keyMoments: key,
  };
}

export const CLASSIFICATION_LABEL: Record<Classification, string> = {
  brilliant: 'Brilliant', great: 'Great move', best: 'Best', excellent: 'Excellent', good: 'Good', book: 'Book',
  inaccuracy: 'Inaccuracy', mistake: 'Mistake', miss: 'Miss', blunder: 'Blunder',
};

export const CLASSIFICATION_GLYPH: Record<Classification, string> = {
  brilliant: '!!', great: '!', best: '★', excellent: '✓', good: '·', book: '♞', inaccuracy: '?!', mistake: '?', miss: '✕', blunder: '??',
};

export const CLASSIFICATION_COLOR: Record<Classification, string> = {
  brilliant: '#1bb3a4', great: '#5b8bb2', best: '#81b64c', excellent: '#96bc4b', good: '#a3b18a', book: '#a88865',
  inaccuracy: '#f7c631', mistake: '#e58f2a', miss: '#ee6b6e', blunder: '#ca3431',
};

export { CLASSIFICATION_ORDER };
