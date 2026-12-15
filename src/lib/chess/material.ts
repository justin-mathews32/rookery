import type { Color, PieceSymbol } from 'chess.js';
import type { MoveRecord } from './moves';

export const PIECE_VALUES: Record<PieceSymbol, number> = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 };

/** Material on the board in points for each side, read from a FEN. */
export function materialFromFen(fen: string): { white: number; black: number } {
  const board = fen.split(' ')[0] ?? '';
  let white = 0;
  let black = 0;
  for (const ch of board) {
    const lower = ch.toLowerCase();
    if (!(lower in PIECE_VALUES)) continue;
    const v = PIECE_VALUES[lower as PieceSymbol];
    if (ch === lower) black += v;
    else white += v;
  }
  return { white, black };
}

/** Positive when White is ahead. */
export function materialDiff(fen: string): number {
  const m = materialFromFen(fen);
  return m.white - m.black;
}

const ORDER: PieceSymbol[] = ['q', 'r', 'b', 'n', 'p'];

/**
 * Pieces each side has captured, as of `ply` moves played. `capturedBy.white` lists BLACK pieces
 * that White has taken (and vice versa).
 */
export function capturedPieces(moves: readonly MoveRecord[], ply: number): Record<Color, PieceSymbol[]> {
  const out: Record<Color, PieceSymbol[]> = { w: [], b: [] };
  for (const m of moves.slice(0, ply)) {
    if (m.captured) out[m.color].push(m.captured);
  }
  for (const c of ['w', 'b'] as const) out[c].sort((a, b) => ORDER.indexOf(a) - ORDER.indexOf(b));
  return out;
}
