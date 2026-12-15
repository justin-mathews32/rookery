import { Chess } from 'chess.js';

/** '*' marks an imported game whose result is unknown. */
export type Result = '1-0' | '0-1' | '1/2-1/2' | '*';
export type Reason = 'checkmate' | 'stalemate' | 'insufficient' | 'repetition' | 'fifty-move' | 'resignation' | 'timeout' | 'agreement';

export interface Outcome {
  result: Result;
  reason: Reason;
}

/** The result of the position, or null while the game is still going. */
export function outcomeOf(chess: Chess): Outcome | null {
  if (chess.isCheckmate()) return { result: chess.turn() === 'w' ? '0-1' : '1-0', reason: 'checkmate' };
  if (chess.isStalemate()) return { result: '1/2-1/2', reason: 'stalemate' };
  if (chess.isInsufficientMaterial()) return { result: '1/2-1/2', reason: 'insufficient' };
  if (chess.isThreefoldRepetition()) return { result: '1/2-1/2', reason: 'repetition' };
  if (chess.isDraw()) return { result: '1/2-1/2', reason: 'fifty-move' };
  return null;
}

export const REASON_TEXT: Record<Reason, string> = {
  checkmate: 'by checkmate',
  stalemate: 'by stalemate',
  insufficient: 'by insufficient material',
  repetition: 'by repetition',
  'fifty-move': 'by the 50-move rule',
  resignation: 'by resignation',
  timeout: 'on time',
  agreement: 'by agreement',
};

export function describeOutcome(o: Outcome, userSide: 'white' | 'black'): { headline: string; won: boolean | null } {
  if (o.result === '1/2-1/2') return { headline: `Draw ${REASON_TEXT[o.reason]}`, won: null };
  const userWon = (o.result === '1-0') === (userSide === 'white');
  return { headline: `${userWon ? 'You won' : 'You lost'} ${REASON_TEXT[o.reason]}`, won: userWon };
}

export interface TimeControl {
  id: string;
  label: string;
  /** Initial time per side in ms; null for untimed. */
  baseMs: number | null;
  incrementMs: number;
}

export const TIME_CONTROLS: readonly TimeControl[] = [
  { id: 'none', label: 'No clock', baseMs: null, incrementMs: 0 },
  { id: '10+0', label: '10 min', baseMs: 10 * 60_000, incrementMs: 0 },
  { id: '5+3', label: '5 | 3', baseMs: 5 * 60_000, incrementMs: 3000 },
  { id: '3+2', label: '3 | 2', baseMs: 3 * 60_000, incrementMs: 2000 },
];

export const getTimeControl = (id: string): TimeControl => TIME_CONTROLS.find((t) => t.id === id) ?? TIME_CONTROLS[0]!;

export interface Clocks {
  white: number;
  black: number;
}

/** Subtract elapsed time from the side to move. Returns the loser on time, if any. */
export function tickClocks(c: Clocks, side: 'white' | 'black', elapsedMs: number): { clocks: Clocks; flagged: 'white' | 'black' | null } {
  const next = { ...c, [side]: Math.max(0, c[side] - elapsedMs) };
  return { clocks: next, flagged: next[side] <= 0 ? side : null };
}

export function addIncrement(c: Clocks, side: 'white' | 'black', incrementMs: number): Clocks {
  return { ...c, [side]: c[side] + incrementMs };
}

/**
 * A player who runs out of time loses, unless the opponent cannot possibly checkmate
 * (only a bare king, or king + one minor piece).
 */
export function timeoutOutcome(chess: Chess, flagged: 'white' | 'black'): Outcome {
  const opp = flagged === 'white' ? 'b' : 'w';
  let minors = 0;
  let other = 0;
  for (const row of chess.board()) {
    for (const sq of row) {
      if (!sq || sq.color !== opp || sq.type === 'k') continue;
      if (sq.type === 'n' || sq.type === 'b') minors++;
      else other++;
    }
  }
  if (other === 0 && minors <= 1) return { result: '1/2-1/2', reason: 'timeout' };
  return { result: flagged === 'white' ? '0-1' : '1-0', reason: 'timeout' };
}

/** How a game is stored and shown in history. */
export interface SavedGame {
  id?: number;
  pgn: string;
  startFen: string;
  result: Result;
  reason: Reason;
  userSide: 'white' | 'black';
  botLevel: string;
  openingId: string | null;
  timeControl: string;
  startedAt: number;
  finishedAt: number;
  plies: number;
  hintsUsed: number;
}
