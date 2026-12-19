import type { DrawShape } from '@lichess-org/chessground/draw';
import type { Key } from '@lichess-org/chessground/types';
import type { PieceSymbol, Square } from 'chess.js';
import { useMemo, type ReactNode } from 'react';
import { useStore } from 'zustand';
import { capturedPieces, materialDiff } from '@/lib/chess/material';
import { viewedFen, type GameStore } from '@/stores/gameStore';
import { useSettings } from '@/stores/settingsStore';
import { useIsDesktop } from '@/lib/useMediaQuery';
import { EvalBar } from './EvalBar';
import { GameBoard } from './GameBoard';
import { PlayerCard } from './PlayerCard';

export interface PlayerInfo {
  name: string;
  rating?: string | number;
  bot?: boolean;
  clockMs?: number;
  clockActive?: boolean;
}

export interface BoardColumnProps {
  store: GameStore;
  white: PlayerInfo;
  black: PlayerInfo;
  movable?: 'white' | 'black' | 'both' | 'none';
  shapes?: DrawShape[];
  squareClasses?: Map<Key, string>;
  onUserMove?: (from: Square, to: Square, promotion?: PieceSymbol) => void;
  onUserShapes?: (shapes: DrawShape[]) => void;
  intercept?: (from: Square, to: Square, promotion?: PieceSymbol) => boolean;
  premove?: boolean;
  /** Evaluation shown in the bar (White's point of view). Pass undefined for "no engine". */
  evalCp?: number | null;
  evalMate?: number | null;
  evalLoading?: boolean;
  evalResult?: '1-0' | '0-1' | '½-½';
  /** Hide the evaluation bar for screens that have no engine. */
  hideEvalBar?: boolean;
  /** Extra content rendered between the board and the bottom player card (e.g. a banner). */
  below?: ReactNode;
  overlay?: ReactNode;
  /** A brief confirmation or error flash on the board (see Board). */
  fx?: { kind: 'good' | 'bad'; id: number } | null;
}

export function BoardColumn(p: BoardColumnProps) {
  const showEvalSetting = useSettings((s) => s.showEvalBar);
  const showEvalBar = showEvalSetting && !p.hideEvalBar;
  const desktop = useIsDesktop();
  const startFen = useStore(p.store, (s) => s.startFen);
  const moves = useStore(p.store, (s) => s.moves);
  const ply = useStore(p.store, (s) => s.ply);
  const orientation = useStore(p.store, (s) => s.orientation);

  const diff = materialDiff(viewedFen({ startFen, moves, ply }));
  const caps = useMemo(() => capturedPieces(moves, ply), [moves, ply]);

  const card = (color: 'white' | 'black', position: 'top' | 'bottom') => {
    const info = color === 'white' ? p.white : p.black;
    const mine = color === 'white' ? 'w' : 'b';
    const adv = color === 'white' ? diff : -diff;
    return (
      <PlayerCard
        {...info}
        position={position}
        captured={caps[mine]}
        capturedColor={mine === 'w' ? 'b' : 'w'}
        materialDiff={Math.max(0, adv)}
      />
    );
  };

  const top = orientation === 'white' ? 'black' : 'white';
  const bottom = orientation === 'white' ? 'white' : 'black';

  return (
    <div
      className="mx-auto flex w-full flex-col gap-2"
      style={{ maxWidth: 'max(320px, calc(100dvh - 8.5rem - var(--strip-h, 0px)))' }}
      data-testid="board-column"
    >
      <div className={showEvalBar && desktop ? 'pl-7' : ''}>{card(top, 'top')}</div>
      {showEvalBar && !desktop && (
        <EvalBar
          cp={p.evalCp}
          mate={p.evalMate}
          orientation={orientation}
          loading={p.evalLoading}
          result={p.evalResult}
          horizontal
        />
      )}
      <div className="flex items-stretch gap-2">
        {showEvalBar && desktop && (
          <EvalBar
            cp={p.evalCp}
            mate={p.evalMate}
            orientation={orientation}
            loading={p.evalLoading}
            result={p.evalResult}
          />
        )}
        <div className="relative min-w-0 flex-1">
          <GameBoard
            store={p.store}
            movable={p.movable}
            shapes={p.shapes}
            squareClasses={p.squareClasses}
            onUserMove={p.onUserMove}
            onUserShapes={p.onUserShapes}
            intercept={p.intercept}
            premove={p.premove}
            fx={p.fx}
          />
          {p.overlay}
        </div>
      </div>
      {p.below}
      <div className={showEvalBar && desktop ? 'pl-7' : ''}>{card(bottom, 'bottom')}</div>
    </div>
  );
}
