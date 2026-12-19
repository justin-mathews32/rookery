import { Chessground } from '@lichess-org/chessground';
import type { Api } from '@lichess-org/chessground/api';
import type { Config } from '@lichess-org/chessground/config';
import type { DrawShape } from '@lichess-org/chessground/draw';
import type { Key } from '@lichess-org/chessground/types';
import '@lichess-org/chessground/assets/chessground.base.css';
import type { PieceSymbol, Square } from 'chess.js';
import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { PIECE_CODES, boardBackground, pieceUrl, type PieceSetId } from '@/lib/themes';
import { useBoardTheme } from '@/stores/useBoardTheme';
import { useSettings } from '@/stores/settingsStore';
import { squareFromPoint } from '@/lib/board/arrowGeometry';

/** How long a touch must stay on a square to highlight it. */
const LONG_PRESS_MS = 450;
import { ArrowLayer, asMarkColor, type Mark, type MarkColor } from './ArrowLayer';
import { PromotionPicker } from './PromotionPicker';

export interface BoardProps {
  fen: string;
  orientation: 'white' | 'black';
  turn: 'white' | 'black';
  lastMove?: [Square, Square];
  inCheck?: boolean;
  dests?: Map<Square, Square[]>;
  /** A square to show as selected (with its legal-move dots when `dests` has it). */
  selected?: Square;
  /** A short flash on the board: a quiet ring for a correct move, a shake for a wrong one. Change `id` to replay it. */
  fx?: { kind: 'good' | 'bad'; id: number } | null;
  /** Fixed marks drawn over the board (for example the sample annotations in Settings). */
  marks?: Mark[];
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
  const {
    fen,
    orientation,
    turn,
    lastMove,
    inCheck,
    dests,
    movable = 'both',
    shapes,
    squareClasses,
    premove,
    selected,
    marks,
    fx,
  } = props;
  const theme = useBoardTheme();
  const pieceSet = useSettings((s) => s.pieceSet);
  const showCoordinates = useSettings((s) => s.showCoordinates);
  const animationMs = useSettings((s) => s.animationMs);

  const hostRef = useRef<HTMLDivElement>(null);
  /** Pixel size of the 8x8 grid (Chessground's own container); null until measured. */
  const [side, setSide] = useState<number | null>(null);
  const apiRef = useRef<Api | null>(null);
  const propsRef = useRef(props);
  useEffect(() => {
    propsRef.current = props;
  });
  // Chessground's config merge ignores later changes to a Map, so custom squares live in one stable
  // Map that we mutate and then redraw.
  const customRef = useRef(new Map<Key, string>());
  const [promo, setPromo] = useState<{ from: Square; to: Square } | null>(null);
  // Arrows and highlights the user draws with the right mouse button.
  const [userMarks, setUserMarks] = useState<Mark[]>([]);
  const [draft, setDraft] = useState<{ from: string; to?: string; mod: MarkColor | null } | null>(null);
  // Touch screens: pressing and holding a square highlights it, like a right-click does with a mouse.
  const press = useRef<{ timer: ReturnType<typeof setTimeout>; x: number; y: number } | null>(null);
  const wrapRef = useRef<HTMLDivElement>(null);
  const [fxClass, setFxClass] = useState('');
  const fxId = fx?.id;
  const fxKind = fx?.kind;
  useEffect(() => {
    if (fxId === undefined || !fxKind) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- a transient animation class
    setFxClass(`fx-${fxKind}`);
    const t = setTimeout(() => setFxClass(''), 360);
    return () => clearTimeout(t);
  }, [fxId, fxKind]);

  const config = useMemo<Config>(
    () => ({
      fen,
      orientation,
      turnColor: turn,
      check: inCheck ?? false,
      lastMove: lastMove as Key[] | undefined,
      selected: selected as Key | undefined,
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
      // Arrows and highlights are drawn by <ArrowLayer>; Chessground only draws custom badges.
      drawable: { enabled: false, visible: true, autoShapes: (shapes ?? []).filter((x) => x.customSvg) },
    }),
    [
      fen,
      orientation,
      turn,
      inCheck,
      lastMove,
      showCoordinates,
      animationMs,
      movable,
      dests,
      premove,
      shapes,
      selected,
    ],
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
    });
    apiRef.current = api;
    // Chessground rounds its board down to a multiple of 8 px, so the mark layer follows that exact size.
    let frame = 0;
    const measure = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const w = host.querySelector('cg-container')?.getBoundingClientRect().width ?? 0;
        if (w > 0) setSide(w);
      });
    };
    const watch = new ResizeObserver(measure);
    watch.observe(host);
    return () => {
      cancelAnimationFrame(frame);
      watch.disconnect();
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
      lastFen.current = fen;
      setUserMarks([]);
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
    const vars: Record<string, string> = {
      '--board-bg': boardBackground(theme),
      '--coord-on-light': theme.coordOnLight,
      '--coord-on-dark': theme.coordOnDark,
    };
    for (const code of PIECE_CODES) vars[`--p-${code}`] = `url("${pieceUrl(pieceSet as PieceSetId, code)}")`;
    return vars as CSSProperties;
  }, [theme, pieceSet]);

  const squareAt = (e: { clientX: number; clientY: number }): string | null => {
    const r = (hostRef.current?.querySelector('cg-container') ?? wrapRef.current)?.getBoundingClientRect();
    return r ? squareFromPoint(e.clientX - r.left, e.clientY - r.top, r.width, r.height, orientation) : null;
  };
  /** Shift, Ctrl/Cmd or Alt pick another color; with no key held, arrows are orange and squares are red. */
  const modifierColor = (e: {
    shiftKey: boolean;
    ctrlKey: boolean;
    altKey: boolean;
    metaKey: boolean;
  }): MarkColor | null =>
    e.shiftKey ? 'green' : e.ctrlKey || e.metaKey ? 'blue' : e.altKey ? 'yellow' : null;

  const commitMark = (m: Mark) => {
    setUserMarks((cur) => {
      const same = (x: Mark) => x.from === m.from && (x.to ?? '') === (m.to ?? '');
      const existing = cur.find(same);
      // Drawing the same thing in the same color again removes it; in another color it recolors it.
      return existing
        ? cur.filter((x) => !same(x)).concat(existing.color === m.color ? [] : [m])
        : [...cur, m];
    });
  };
  const draftToMark = (d: { from: string; to?: string; mod: MarkColor | null }): Mark =>
    d.to && d.to !== d.from
      ? { from: d.from, to: d.to, color: d.mod ?? 'orange' }
      : { from: d.from, color: d.mod ?? 'red' };

  const clearMarks = () => setUserMarks((cur) => (cur.length ? [] : cur));
  const stopPress = () => {
    if (press.current) clearTimeout(press.current.timer);
    press.current = null;
  };

  const onPointerDown = (e: React.PointerEvent) => {
    if (e.button === 2) {
      const sq = squareAt(e);
      if (!sq) return;
      e.preventDefault();
      e.currentTarget.setPointerCapture?.(e.pointerId);
      setDraft({ from: sq, mod: modifierColor(e) });
    } else if (e.button === 0) {
      if (e.pointerType === 'touch') {
        // A touch might become a long press, so what is drawn is cleared when it turns out to be a tap or a drag.
        const sq = squareAt(e);
        stopPress();
        if (sq) {
          press.current = {
            x: e.clientX,
            y: e.clientY,
            timer: setTimeout(() => {
              commitMark({ from: sq, color: 'red' });
              navigator.vibrate?.(12);
              press.current = null;
            }, LONG_PRESS_MS),
          };
        } else clearMarks();
      } else {
        // Any ordinary click on the board clears what was drawn.
        clearMarks();
      }
    }
  };
  const onPointerMove = (e: React.PointerEvent) => {
    if (press.current && Math.hypot(e.clientX - press.current.x, e.clientY - press.current.y) > 10) {
      stopPress(); // the finger moved: it is a drag, not a long press
      clearMarks();
    }
    if (!draft) return;
    const sq = squareAt(e);
    if (sq && sq !== (draft.to ?? draft.from)) setDraft({ ...draft, to: sq });
  };
  const onPointerUp = (e: React.PointerEvent) => {
    if (e.pointerType === 'touch') {
      if (press.current) clearMarks(); // released before the long press: a tap
      stopPress();
    }
    if (!draft || e.button !== 2) return;
    commitMark(draftToMark(draft));
    setDraft(null);
  };

  useEffect(() => {
    propsRef.current.onUserShapes?.(
      userMarks.map((m) => ({ orig: m.from as Key, dest: m.to as Key | undefined, brush: m.color })),
    );
  }, [userMarks]);

  const cancelPromo = () => {
    setPromo(null);
    apiRef.current?.set(configRef.current);
  };

  return (
    <div
      className={`rk-board orientation-${orientation} relative aspect-square w-full select-none ${fxClass} ${props.className ?? ''}`}
      style={{
        ...style,
        ...(side ? ({ '--grid': `${side}px` } as CSSProperties) : null),
        containerType: 'inline-size',
      }}
      data-testid="board"
      ref={wrapRef}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={() => {
        stopPress();
        setDraft(null);
      }}
      onContextMenu={(e) => e.preventDefault()}
    >
      <div ref={hostRef} className="h-full w-full" />
      <ArrowLayer
        marks={[
          ...(shapes ?? [])
            .filter((x) => !x.customSvg)
            .map<Mark>((x) => ({ from: x.orig, to: x.dest, color: asMarkColor(x.brush) })),
          ...(marks ?? []),
          ...userMarks,
        ]}
        ghost={draft ? draftToMark(draft) : null}
        orientation={orientation}
        size={side}
      />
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
