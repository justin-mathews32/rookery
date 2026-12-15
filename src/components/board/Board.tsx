import { Chessground } from '@lichess-org/chessground';
import type { Api } from '@lichess-org/chessground/api';
import type { Config } from '@lichess-org/chessground/config';
import type { DrawShape } from '@lichess-org/chessground/draw';
import type { Key } from '@lichess-org/chessground/types';
import '@lichess-org/chessground/assets/chessground.base.css';
import type { PieceSymbol, Square } from 'chess.js';
import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { PIECE_CODES, boardBackground, getBoardTheme, pieceUrl, type PieceSetId } from '@/lib/themes';
import { useSettings } from '@/stores/settingsStore';
import { PromotionPicker } from './PromotionPicker';

export interface BoardProps {
  fen: string;
  orientation: 'white' | 'black';
  turn: 'white' | 'black';
  lastMove?: [Square, Square];
  inCheck?: boolean;
  dests?: Map<Square, Square[]>;
  /** Which side's pieces the user may move. */
  movable?: 'white' | 'black' | 'both' | 'none';
  /** Return false when the move was rejected so the board snaps back. */
  onMove?: (from: Square, to: Square, promotion?: PieceSymbol) => boolean | void;
  /** Arrows and circles drawn by the app (not by the user). */
  shapes?: DrawShape[];
  /** Extra square highlights, e.g. { e4: 'wrong' }. */
  squareClasses?: Map<Key, string>;
  /** Called when the user draws arrows with the right mouse button. */
  onUserShapes?: (shapes: DrawShape[]) => void;
  premove?: boolean;
  onPremove?: (from: Square, to: Square) => void;
  className?: string;
}

function isPromotion(api: Api, from: Key, to: Key): boolean {
  const piece = api.state.pieces.get(to);
  if (!piece || piece.role !== 'pawn') return false;
  void from;
  return to.endsWith('8') || to.endsWith('1');
}

export function Board(props: BoardProps) {
  const { fen, orientation, turn, lastMove, inCheck, dests, movable = 'both', shapes, squareClasses, premove } = props;
  const boardTheme = useSettings((s) => s.boardTheme);
  const pieceSet = useSettings((s) => s.pieceSet);
  const showCoordinates = useSettings((s) => s.showCoordinates);
  const animationMs = useSettings((s) => s.animationMs);

  const hostRef = useRef<HTMLDivElement>(null);
  const apiRef = useRef<Api | null>(null);
  const propsRef = useRef(props);
  useEffect(() => {
    propsRef.current = props;
  });
  // Chessground's config merge ignores later changes to a Map, so custom squares live in one stable
  // Map that we mutate and then redraw.
  const customRef = useRef(new Map<Key, string>());
  const [promo, setPromo] = useState<{ from: Square; to: Square } | null>(null);

  const config = useMemo<Config>(
    () => ({
      fen,
      orientation,
      turnColor: turn,
      check: inCheck ?? false,
      lastMove: lastMove as Key[] | undefined,
      coordinates: showCoordinates,
      viewOnly: false,
      autoCastle: true,
      highlight: { lastMove: true, check: true },
      animation: { enabled: animationMs > 0, duration: animationMs },
      movable: {
        free: false,
        color: movable === 'none' ? undefined : movable,
        dests: dests as Map<Key, Key[]> | undefined,
        showDests: true,
      },
      premovable: { enabled: !!premove, showDests: true },
      draggable: { enabled: true, showGhost: true },
      drawable: { enabled: true, visible: true, autoShapes: shapes ?? [] },
    }),
    [fen, orientation, turn, inCheck, lastMove, showCoordinates, animationMs, movable, dests, premove, shapes],
  );
  const configRef = useRef(config);
  useEffect(() => {
    configRef.current = config;
  }, [config]);

  const finishMove = useCallback((from: Square, to: Square, promotion?: PieceSymbol) => {
    const accepted = propsRef.current.onMove?.(from, to, promotion);
    // A rejected move leaves the parent's position unchanged, so put the piece back.
    if (accepted === false) apiRef.current?.set(configRef.current);
  }, []);

  // Create once.
  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    const api = Chessground(host, {
      ...configRef.current,
      highlight: { lastMove: true, check: true, custom: customRef.current },
      movable: {
        ...configRef.current.movable,
        events: {
          after: (orig, dest) => {
            if (isPromotion(api, orig, dest)) {
              setPromo({ from: orig as Square, to: dest as Square });
              return;
            }
            finishMove(orig as Square, dest as Square);
          },
        },
      },
      premovable: {
        ...configRef.current.premovable,
        events: { set: (o, d) => propsRef.current.onPremove?.(o as Square, d as Square) },
      },
      drawable: {
        ...configRef.current.drawable,
        onChange: (s) => propsRef.current.onUserShapes?.(s),
      },
    });
    apiRef.current = api;
    return () => {
      api.destroy();
      apiRef.current = null;
    };
  }, [finishMove]);

  // Sync props into Chessground; a new position also clears user-drawn arrows.
  const lastFen = useRef(fen);
  useEffect(() => {
    const api = apiRef.current;
    if (!api) return;
    const next: Config = { ...config };
    if (lastFen.current !== fen) {
      next.drawable = { ...config.drawable, shapes: [] };
      lastFen.current = fen;
    }
    api.set(next);
    // A queued premove is played as soon as it is the user's turn again.
    if (premove) api.playPremove();
  }, [config, fen, premove]);

  useEffect(() => {
    const m = customRef.current;
    m.clear();
    squareClasses?.forEach((v, k) => m.set(k, v));
    apiRef.current?.redrawAll();
  }, [squareClasses]);

  const style = useMemo(() => {
    const theme = getBoardTheme(boardTheme);
    const vars: Record<string, string> = { '--board-bg': boardBackground(theme) };
    for (const code of PIECE_CODES) vars[`--p-${code}`] = `url("${pieceUrl(pieceSet as PieceSetId, code)}")`;
    return vars as CSSProperties;
  }, [boardTheme, pieceSet]);

  const cancelPromo = () => {
    setPromo(null);
    apiRef.current?.set(configRef.current);
  };

  return (
    <div
      className={`rk-board orientation-${orientation} relative aspect-square w-full select-none ${props.className ?? ''}`}
      style={{ ...style, containerType: 'inline-size' }}
      data-testid="board"
    >
      <div ref={hostRef} className="h-full w-full" />
      {promo && (
        <PromotionPicker
          to={promo.to}
          orientation={orientation}
          color={turn === 'white' ? 'w' : 'b'}
          pieceSet={pieceSet}
          onPick={(p) => {
            const m = promo;
            setPromo(null);
            finishMove(m.from, m.to, p);
          }}
          onCancel={cancelPromo}
        />
      )}
    </div>
  );
}
