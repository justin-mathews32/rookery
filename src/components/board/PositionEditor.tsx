import { Chessground } from '@lichess-org/chessground';
import type { Api } from '@lichess-org/chessground/api';
import '@lichess-org/chessground/assets/chessground.base.css';
import { Chess } from 'chess.js';
import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { Button } from '@/components/ui/Button';
import { PIECE_CODES, boardBackground, getBoardTheme, pieceUrl, type PieceSetId } from '@/lib/themes';
import { START_FEN } from '@/lib/chess/moves';
import { useSettings } from '@/stores/settingsStore';

const ROLE: Record<string, 'king' | 'queen' | 'rook' | 'bishop' | 'knight' | 'pawn'> = {
  K: 'king', Q: 'queen', R: 'rook', B: 'bishop', N: 'knight', P: 'pawn',
};

/** Drag pieces from the palette onto the board, drag them around, or drag one off the board to delete it. */
export function PositionEditor({ initialFen, onApply, onCancel }: { initialFen: string; onApply: (fen: string) => void; onCancel: () => void }) {
  const boardTheme = useSettings((s) => s.boardTheme);
  const pieceSet = useSettings((s) => s.pieceSet) as PieceSetId;
  const hostRef = useRef<HTMLDivElement>(null);
  const apiRef = useRef<Api | null>(null);
  const parts = initialFen.split(' ');
  const [turn, setTurn] = useState<'w' | 'b'>(parts[1] === 'b' ? 'b' : 'w');
  const [castling, setCastling] = useState(parts[2] && parts[2] !== '-' ? parts[2] : '');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!hostRef.current) return;
    const api = Chessground(hostRef.current, {
      fen: initialFen.split(' ')[0],
      movable: { free: true, color: 'both', showDests: false },
      draggable: { enabled: true, deleteOnDropOff: true, showGhost: true },
      selectable: { enabled: false },
      premovable: { enabled: false },
      highlight: { lastMove: false, check: false },
      animation: { enabled: false },
      drawable: { enabled: false },
      coordinates: true,
    });
    apiRef.current = api;
    return () => api.destroy();
  }, [initialFen]);

  const style = useMemo(() => {
    const vars: Record<string, string> = { '--board-bg': boardBackground(getBoardTheme(boardTheme)) };
    for (const code of PIECE_CODES) vars[`--p-${code}`] = `url("${pieceUrl(pieceSet, code)}")`;
    return vars as CSSProperties;
  }, [boardTheme, pieceSet]);

  const setBoard = (fen: string) => apiRef.current?.set({ fen });

  const apply = () => {
    const placement = apiRef.current?.getFen() ?? '8/8/8/8/8/8/8/8';
    const fen = `${placement} ${turn} ${castling || '-'} - 0 1`;
    try {
      const chess = new Chess(fen);
      void chess;
    } catch {
      // chess.js rejects impossible castling rights; retry without them before giving up.
      try {
        new Chess(`${placement} ${turn} - - 0 1`);
        onApply(`${placement} ${turn} - - 0 1`);
        return;
      } catch (e) {
        setError(e instanceof Error ? e.message.replace(/^Invalid FEN: /, '') : 'Invalid position');
        return;
      }
    }
    onApply(fen);
  };

  const startDrag = (code: string) => (e: React.PointerEvent) => {
    const color = code[0] === 'w' ? 'white' : 'black';
    const role = ROLE[code[1]!]!;
    apiRef.current?.dragNewPiece({ color, role }, e.nativeEvent as MouseEvent, true);
  };

  return (
    <div className="flex flex-col gap-3" style={style}>
      <div className="rk-board relative aspect-square w-full" style={{ containerType: 'inline-size' }}>
        <div ref={hostRef} className="h-full w-full" />
      </div>
      {(['b', 'w'] as const).map((c) => (
        <div key={c} className="flex justify-between rounded-lg bg-panel-2 px-1">
          {(['K', 'Q', 'R', 'B', 'N', 'P'] as const).map((p) => (
            <button
              key={p}
              aria-label={`Drag a ${c === 'w' ? 'white' : 'black'} ${ROLE[p]}`}
              onPointerDown={startDrag(c + p)}
              className="h-11 w-11 cursor-grab touch-none bg-contain bg-center bg-no-repeat"
              style={{ backgroundImage: `url(${pieceUrl(pieceSet, c + p)})` }}
            />
          ))}
        </div>
      ))}
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm">
        <label className="flex items-center gap-2">
          Side to move
          <select
            value={turn}
            onChange={(e) => setTurn(e.target.value as 'w' | 'b')}
            className="rounded-md border border-line bg-panel-2 px-2 py-1"
          >
            <option value="w">White</option>
            <option value="b">Black</option>
          </select>
        </label>
        {(['K', 'Q', 'k', 'q'] as const).map((c) => (
          <label key={c} className="flex items-center gap-1.5">
            <input
              type="checkbox"
              checked={castling.includes(c)}
              onChange={(e) => setCastling(['K', 'Q', 'k', 'q'].filter((x) => (x === c ? e.target.checked : castling.includes(x))).join(''))}
              className="accent-[#81b64c]"
            />
            {c === 'K' ? 'O-O' : c === 'Q' ? 'O-O-O' : c === 'k' ? '…O-O' : '…O-O-O'}
          </label>
        ))}
      </div>
      <div className="flex flex-wrap gap-2">
        <Button size="sm" onClick={() => setBoard(START_FEN.split(' ')[0]!)}>Start position</Button>
        <Button size="sm" onClick={() => setBoard('8/8/8/8/8/8/8/8')}>Clear</Button>
      </div>
      {error && <p role="alert" className="text-sm text-danger-text">{error}</p>}
      <div className="flex justify-end gap-2">
        <Button variant="ghost" onClick={onCancel}>Cancel</Button>
        <Button variant="primary" onClick={apply}>Use position</Button>
      </div>
    </div>
  );
}
