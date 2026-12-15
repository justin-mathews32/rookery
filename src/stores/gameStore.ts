import { Chess, type Color, type PieceSymbol, type Square } from 'chess.js';
import { create, type StoreApi, type UseBoundStore } from 'zustand';
import { START_FEN, parsePgn, replaySan, toPgn, toRecord, type MoveRecord } from '@/lib/chess/moves';

export interface GameState {
  startFen: string;
  moves: MoveRecord[];
  /** Number of moves played in the position being viewed (0 = start). */
  ply: number;
  orientation: 'white' | 'black';
  headers: Record<string, string>;
  /** Try to play a move at the viewed position. Returns the record, or null when illegal. */
  makeMove: (from: Square, to: Square, promotion?: PieceSymbol) => MoveRecord | null;
  goTo: (ply: number) => void;
  step: (delta: number) => void;
  toStart: () => void;
  toEnd: () => void;
  /** Drop every move after `plies` (used for takebacks). */
  truncate: (plies: number) => void;
  flip: () => void;
  reset: (fen?: string) => boolean;
  loadPgn: (pgn: string) => boolean;
  /** Replace the game with these SAN moves from the start position and view ply `ply` (default: the end). */
  loadSan: (sans: readonly string[], ply?: number) => boolean;
  exportPgn: () => string;
}

export type GameStore = UseBoundStore<StoreApi<GameState>>;

export function fenAtPly(startFen: string, moves: readonly MoveRecord[], ply: number): string {
  if (ply <= 0) return startFen;
  return moves[Math.min(ply, moves.length) - 1]?.fenAfter ?? startFen;
}

export function createGameStore(startFen: string = START_FEN): GameStore {
  return create<GameState>((set, get) => ({
    startFen,
    moves: [],
    ply: 0,
    orientation: 'white',
    headers: {},
    makeMove: (from, to, promotion) => {
      const { startFen: sf, moves, ply } = get();
      const chess = new Chess(fenAtPly(sf, moves, ply));
      let record: MoveRecord;
      try {
        record = toRecord(chess.move({ from, to, promotion }));
      } catch {
        return null;
      }
      const next = moves[ply];
      if (next && next.uci === record.uci) {
        set({ ply: ply + 1 });
        return next;
      }
      set({ moves: [...moves.slice(0, ply), record], ply: ply + 1 });
      return record;
    },
    goTo: (ply) => set((s) => ({ ply: Math.max(0, Math.min(s.moves.length, ply)) })),
    step: (delta) => set((s) => ({ ply: Math.max(0, Math.min(s.moves.length, s.ply + delta)) })),
    toStart: () => set({ ply: 0 }),
    toEnd: () => set((s) => ({ ply: s.moves.length })),
    truncate: (plies) => set((s) => ({ moves: s.moves.slice(0, Math.max(0, plies)), ply: Math.min(s.ply, Math.max(0, plies)) })),
    flip: () => set((s) => ({ orientation: s.orientation === 'white' ? 'black' : 'white' })),
    reset: (fen = START_FEN) => {
      try {
        new Chess(fen);
      } catch {
        return false;
      }
      set({ startFen: fen, moves: [], ply: 0, headers: {} });
      return true;
    },
    loadPgn: (pgn) => {
      const parsed = parsePgn(pgn);
      if (!parsed || parsed.moves.length === 0) return false;
      set({ startFen: parsed.startFen, moves: parsed.moves, ply: parsed.moves.length, headers: parsed.headers });
      return true;
    },
    loadSan: (sans, ply) => {
      const moves = replaySan(sans, get().startFen);
      if (!moves) return false;
      set({ moves, ply: Math.max(0, Math.min(moves.length, ply ?? moves.length)) });
      return true;
    },
    exportPgn: () => toPgn(get().startFen, get().moves, get().headers),
  }));
}

export function viewedFen(s: Pick<GameState, 'startFen' | 'moves' | 'ply'>): string {
  return fenAtPly(s.startFen, s.moves, s.ply);
}

export function lastMoveOf(s: Pick<GameState, 'moves' | 'ply'>): [Square, Square] | undefined {
  const m = s.moves[s.ply - 1];
  return m ? [m.from, m.to] : undefined;
}

export type { Color };
