import type { DrawShape } from '@lichess-org/chessground/draw';
import type { Key } from '@lichess-org/chessground/types';
import type { PieceSymbol, Square } from 'chess.js';
import { useEffect, useMemo, useRef } from 'react';
import { useStore } from 'zustand';
import { playMoveSound } from '@/audio/sounds';
import { viewPosition } from '@/lib/chess/moves';
import { lastMoveOf, viewedFen, type GameStore } from '@/stores/gameStore';
import { Board } from './Board';

/** Binds a game store to the Board: legal moves, last move, check, sounds. */
export function GameBoard({
  store,
  movable = 'both',
  shapes,
  squareClasses,
  onUserMove,
  onUserShapes,
  intercept,
  premove,
  fx,
}: {
  store: GameStore;
  movable?: 'white' | 'black' | 'both' | 'none';
  shapes?: DrawShape[];
  squareClasses?: Map<Key, string>;
  /** Called after a legal user move has been applied to the store. */
  onUserMove?: (from: Square, to: Square, promotion?: PieceSymbol) => void;
  onUserShapes?: (shapes: DrawShape[]) => void;
  /** Called before a user move is applied. Return false to reject it (the piece snaps back). */
  intercept?: (from: Square, to: Square, promotion?: PieceSymbol) => boolean;
  premove?: boolean;
  fx?: { kind: 'good' | 'bad'; id: number } | null;
}) {
  const startFen = useStore(store, (s) => s.startFen);
  const moves = useStore(store, (s) => s.moves);
  const ply = useStore(store, (s) => s.ply);
  const orientation = useStore(store, (s) => s.orientation);
  const fen = viewedFen({ startFen, moves, ply });
  const view = useMemo(() => viewPosition(fen), [fen]);
  const lastMove = useMemo(() => lastMoveOf({ moves, ply }), [moves, ply]);

  // Sound whenever the viewed move changes (user move, stepping, loading).
  const prev = useRef({ ply, count: moves.length });
  useEffect(() => {
    const p = prev.current;
    if (p.ply !== ply || p.count !== moves.length) {
      const m = moves[ply - 1];
      if (m && ply > 0) playMoveSound(m);
      prev.current = { ply, count: moves.length };
    }
  }, [ply, moves]);

  return (
    <Board
      fen={fen}
      orientation={orientation}
      turn={view.turn === 'w' ? 'white' : 'black'}
      lastMove={lastMove}
      inCheck={view.inCheck}
      dests={view.dests}
      movable={view.isGameOver ? 'none' : movable}
      shapes={shapes}
      squareClasses={squareClasses}
      premove={premove}
      fx={fx}
      onUserShapes={onUserShapes}
      onMove={(from, to, promotion) => {
        if (intercept && !intercept(from, to, promotion)) return false;
        const rec = store.getState().makeMove(from, to, promotion);
        if (rec) onUserMove?.(from, to, promotion);
        return rec !== null;
      }}
    />
  );
}
