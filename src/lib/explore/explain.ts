import { Chess, type Square } from 'chess.js';
import { moveEffects } from '@/lib/chess/moveEffects';
import { materialFor, type EngineLine, type MoveAnalysis } from '@/lib/review/classify';
import { CLASSIFICATION_LABEL } from '@/lib/review/build';
import type { Score } from '@/lib/review/winProbability';

export type Popularity =
  | { kind: 'listed'; share: number; games: number; rank: number; total: number }
  /** The explorer answered, but this move is not among the moves it lists (it lists the 12 most played). */
  | { kind: 'not-listed'; total: number }
  | { kind: 'unavailable' }
  /** The explorer lookup has not finished yet. */
  | { kind: 'loading' };

export interface Explanation {
  label: string;
  /** One sentence on what the engine thinks of the move. */
  verdict: string;
  /** What the move sets out to do (computed from the position). */
  aims: string[];
  /** What it gives up: material the engine's line loses, or the chances it hands over. */
  givesUp: string[];
  /** Why the engine prefers its own choice, when it is a different move. */
  preferred: string | null;
  popularity: string;
  /** Mover's winning chance before and after, 0..100. */
  win: { before: number; after: number };
}

/** Convert UCI to SAN from a position, or null if not legal. */
export function uciToSan(fen: string, uci: string): string | null {
  try {
    return new Chess(fen).move({
      from: uci.slice(0, 2) as Square,
      to: uci.slice(2, 4) as Square,
      promotion: uci[4],
    }).san;
  } catch {
    return null;
  }
}

/**
 * Material the mover is up or down (in pawns) after the move and the first plies of the engine's reply line,
 * compared with before the move. Negative means the mover lost material. `pv` starts with the opponent's reply.
 */
export function materialSwing(
  fenBefore: string,
  playedUci: string,
  pv: readonly string[],
  plies = 3,
): { swing: number; reply: string | null } {
  try {
    const chess = new Chess(fenBefore);
    const me = chess.turn();
    const opp = me === 'w' ? 'b' : 'w';
    const balance = (fen: string) => materialFor(fen, me) - materialFor(fen, opp);
    const start = balance(fenBefore);
    chess.move({
      from: playedUci.slice(0, 2) as Square,
      to: playedUci.slice(2, 4) as Square,
      promotion: playedUci[4],
    });
    let reply: string | null = null;
    let used = 0;
    // Count whole exchanges only: stop after the opponent's last reply, never in the middle of one.
    const take = Math.min(plies, pv.length);
    const settled = take % 2 === 1 ? take : take - 1;
    for (const u of pv.slice(0, Math.max(0, settled))) {
      const m = chess.move({ from: u.slice(0, 2) as Square, to: u.slice(2, 4) as Square, promotion: u[4] });
      if (used === 0) reply = m.san;
      used++;
    }
    return { swing: balance(chess.fen()) - start, reply };
  } catch {
    return { swing: 0, reply: null };
  }
}

const verdictFor = (c: MoveAnalysis['classification']): string => {
  switch (c) {
    case 'brilliant':
      return 'Stockfish loves it: it gives something up, and it is still among the best moves.';
    case 'great':
      return 'Stockfish agrees: this is the only move that keeps the position in good shape.';
    case 'best':
      return 'This is Stockfish’s top choice.';
    case 'excellent':
      return 'Almost as good as the engine’s top choice.';
    case 'good':
      return 'A sound move. The engine has a slightly better one.';
    case 'book':
      return 'A known opening move.';
    case 'inaccuracy':
      return 'A small slip: playable, but it gives some of the advantage away.';
    case 'mistake':
      return 'A real mistake: it hands the other side a clear edge.';
    case 'miss':
      return 'A missed chance: the previous move gave you something and this move did not take it.';
    case 'blunder':
      return 'A blunder: it badly damages the position.';
  }
};

function plural(n: number, word: string): string {
  return `${n} ${word}${n === 1 ? '' : 's'}`;
}

export function popularityText(p: Popularity, bandLabel: string): string {
  if (p.kind === 'loading') return 'How common it is: still looking it up…';
  if (p.kind === 'unavailable')
    return 'How common it is: unavailable, because the explorer could not be reached.';
  if (p.kind === 'not-listed')
    return `How common it is: not among the 12 most played moves here (${bandLabel}), so it is rare.`;
  const pct = p.share < 0.005 ? 'under 1%' : `${Math.round(p.share * 100)}%`;
  return `How common it is: played in ${pct} of games (${p.games.toLocaleString()} of the ${p.total.toLocaleString()} games where one of the listed moves was played) at ${bandLabel}. It is the ${rankText(p.rank)}.`;
}

function rankText(n: number): string {
  if (n === 1) return 'most popular move';
  if (n === 2) return 'second most popular move';
  if (n === 3) return 'third most popular move';
  return `${n}th most popular move`;
}

export interface ExplainInput {
  fenBefore: string;
  san: string;
  uci: string;
  analysis: MoveAnalysis;
  /** The engine's lines before the move (best first), White POV. */
  before: EngineLine[];
  /** The engine's best line after the move, White POV (its pv starts with the opponent's reply). */
  after: EngineLine | null;
  popularity: Popularity;
  bandLabel: string;
}

/**
 * Plain-language explanation of a move, built only from facts: the engine's evaluation and line, the move's
 * concrete effects on the board (see moveEffects), material in the engine's line, and the explorer's counts.
 * Nothing is guessed; when a fact is not available the sentence says so.
 */
export function explainMove(i: ExplainInput): Explanation {
  const { analysis: a } = i;
  const aims = moveEffects(i.fenBefore, i.san).slice(0, 3);
  const givesUp: string[] = [];

  const swing = materialSwing(
    i.fenBefore,
    i.uci,
    i.after?.pv ?? i.before.find((l) => l.pv[0] === i.uci)?.pv.slice(1) ?? [],
  );
  if (swing.swing <= -1) {
    givesUp.push(
      `In Stockfish’s line${swing.reply ? ` (${swing.reply} in reply)` : ''} you end up ${plural(Math.abs(swing.swing), 'point')} down in material.`,
    );
  } else if (swing.swing >= 1 && a.drop < 5) {
    givesUp.push(`It wins ${plural(swing.swing, 'point')} of material in Stockfish’s line.`);
  }
  if (a.drop >= 5)
    givesUp.push(
      `Your winning chance drops by about ${Math.round(a.drop)} points (from ${Math.round(a.winBest)}% to ${Math.round(a.winPlayed)}%).`,
    );
  if (givesUp.length === 0 && a.sacrifice)
    givesUp.push('It gives up material on purpose, and the engine says the compensation is enough.');

  let preferred: string | null = null;
  const bestUci = a.bestUci;
  if (bestUci && bestUci !== i.uci) {
    const bestSan = uciToSan(i.fenBefore, bestUci);
    if (bestSan) {
      const why = moveEffects(i.fenBefore, bestSan)[0];
      preferred = `Stockfish prefers ${bestSan}${why ? `: ${why.charAt(0).toLowerCase()}${why.slice(1)}` : '.'}`;
    }
  }

  return {
    label: CLASSIFICATION_LABEL[a.classification],
    verdict: verdictFor(a.classification),
    aims,
    givesUp,
    preferred,
    popularity: popularityText(i.popularity, i.bandLabel),
    win: { before: a.winBest, after: a.winPlayed },
  };
}

/** "+0.3", "-1.2", "M3" from White's point of view. */
export function scoreText(s: Score): string {
  if (s.kind === 'mate') return s.value > 0 ? `M${s.value}` : `-M${Math.abs(s.value)}`;
  const v = s.value / 100;
  return `${v > 0 ? '+' : ''}${v.toFixed(1)}`;
}
