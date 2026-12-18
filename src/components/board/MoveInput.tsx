import { Chess, type PieceSymbol, type Square } from 'chess.js';
import { useState } from 'react';
import { toast } from '@/stores/toastStore';

/**
 * Type a move in algebraic notation (for example Nf3 or e8=Q). A keyboard- and screen-reader-friendly
 * alternative to dragging pieces.
 */
export function MoveInput({
  fen, onMove, disabled,
}: { fen: string; onMove: (from: Square, to: Square, promotion?: PieceSymbol) => void; disabled?: boolean }) {
  const [text, setText] = useState('');
  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const san = text.trim();
    if (!san) return;
    try {
      const m = new Chess(fen).move(san);
      onMove(m.from, m.to, m.promotion);
      setText('');
    } catch {
      toast(`"${san}" is not a legal move here`, 'error');
    }
  };
  return (
    <form onSubmit={submit} className="flex gap-2" data-testid="move-input">
      <label className="min-w-0 flex-1">
        <span className="sr-only">Enter a move in algebraic notation, for example Nf3</span>
        <input
          value={text}
          onChange={(e) => setText(e.target.value)}
          disabled={disabled}
          autoComplete="off"
          autoCapitalize="off"
          spellCheck={false}
          placeholder="Type a move, e.g. Nf3"
          className="w-full rounded-control border border-line bg-panel-2 px-3 py-2 text-sm placeholder:text-muted disabled:opacity-50"
        />
      </label>
      <button
        type="submit"
        disabled={disabled || !text.trim()}
        className="rounded-control bg-raise px-3 text-sm font-semibold hover:bg-raise-2 disabled:opacity-40"
      >
        Play
      </button>
    </form>
  );
}
