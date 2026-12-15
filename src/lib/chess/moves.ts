import { Chess, type Color, type Move, type PieceSymbol, type Square } from 'chess.js';

export const START_FEN = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';

export interface MoveRecord {
  san: string;
  uci: string;
  from: Square;
  to: Square;
  promotion?: PieceSymbol;
  color: Color;
  piece: PieceSymbol;
  captured?: PieceSymbol;
  flags: string;
  fenBefore: string;
  fenAfter: string;
  isCheck: boolean;
  isMate: boolean;
}

export function toRecord(m: Move): MoveRecord {
  return {
    san: m.san,
    uci: m.from + m.to + (m.promotion ?? ''),
    from: m.from,
    to: m.to,
    promotion: m.promotion,
    color: m.color,
    piece: m.piece,
    captured: m.captured,
    flags: m.flags,
    fenBefore: m.before,
    fenAfter: m.after,
    isCheck: m.san.includes('+') || m.san.includes('#'),
    isMate: m.san.includes('#'),
  };
}

/** Map of origin square -> legal destination squares, in the shape Chessground expects. */
export function legalDests(chess: Chess): Map<Square, Square[]> {
  const dests = new Map<Square, Square[]>();
  for (const m of chess.moves({ verbose: true })) {
    const list = dests.get(m.from);
    if (list) list.push(m.to);
    else dests.set(m.from, [m.to]);
  }
  return dests;
}

export interface PositionView {
  fen: string;
  turn: Color;
  inCheck: boolean;
  isGameOver: boolean;
  dests: Map<Square, Square[]>;
}

export function viewPosition(fen: string): PositionView {
  const chess = new Chess(fen);
  return {
    fen,
    turn: chess.turn(),
    inCheck: chess.inCheck(),
    isGameOver: chess.isGameOver(),
    dests: legalDests(chess),
  };
}

export function isValidFen(fen: string): boolean {
  try {
    new Chess(fen);
    return true;
  } catch {
    return false;
  }
}

export interface ParsedPgn {
  startFen: string;
  moves: MoveRecord[];
  headers: Record<string, string>;
}

/** Parse a PGN string. Returns null when it is not a valid game. */
export function parsePgn(pgn: string): ParsedPgn | null {
  try {
    const chess = new Chess();
    chess.loadPgn(pgn);
    const headers = chess.getHeaders() as Record<string, string>;
    const history = chess.history({ verbose: true });
    const startFen = headers.FEN && headers.SetUp === '1' ? headers.FEN : START_FEN;
    return { startFen, moves: history.map(toRecord), headers };
  } catch {
    return null;
  }
}

export function toPgn(startFen: string, moves: readonly MoveRecord[], headers: Record<string, string> = {}): string {
  const chess = new Chess(startFen);
  for (const m of moves) chess.move({ from: m.from, to: m.to, promotion: m.promotion });
  for (const [k, v] of Object.entries(headers)) chess.setHeader(k, v);
  // Drop the empty seven-tag-roster placeholders chess.js adds ("?" / "*"); keep real headers.
  return chess
    .pgn()
    .split('\n')
    .filter((l) => !/^\[(Event|Site|Date|Round|White|Black|Result) "(\?|\?\?\?\?\.\?\?\.\?\?|\*)"\]$/.test(l))
    .join('\n')
    .replace(/^\n+/, '');
}

/** Replay SAN moves from a position. Returns null if any move is illegal. */
export function replaySan(sans: readonly string[], startFen: string = START_FEN): MoveRecord[] | null {
  const chess = new Chess(startFen);
  const out: MoveRecord[] = [];
  for (const san of sans) {
    try {
      out.push(toRecord(chess.move(san)));
    } catch {
      return null;
    }
  }
  return out;
}
