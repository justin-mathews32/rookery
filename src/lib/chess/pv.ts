import { Chess } from 'chess.js';

export interface FormattedPv {
  /** SAN moves in order (stops at the first illegal move). */
  san: string[];
  /** Display text with move numbers, e.g. "1. e4 e5 2. Nf3" or "1... e5 2. Nf3". */
  text: string;
  /** The final position after all legal moves were played. */
  fenAfter: string;
}

/** Convert a UCI principal variation to SAN starting from `fen`. */
export function formatPv(fen: string, uciMoves: readonly string[], maxPlies = 10): FormattedPv {
  const chess = new Chess(fen);
  const san: string[] = [];
  let number = Number(fen.split(' ')[5] ?? 1) || 1;
  let white = chess.turn() === 'w';
  const parts: string[] = [];
  for (const uci of uciMoves.slice(0, maxPlies)) {
    try {
      const m = chess.move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] });
      san.push(m.san);
      if (white) parts.push(`${number}. ${m.san}`);
      else {
        parts.push(parts.length === 0 ? `${number}... ${m.san}` : m.san);
        number++;
      }
      white = !white;
    } catch {
      break;
    }
  }
  return { san, text: parts.join(' '), fenAfter: chess.fen() };
}

export function uciToMove(uci: string): { from: string; to: string; promotion?: string } {
  return { from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] };
}
