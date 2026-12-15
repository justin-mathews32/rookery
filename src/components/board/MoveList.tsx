import { useEffect, useRef } from 'react';
import type { MoveRecord } from '@/lib/chess/moves';

export function MoveList({
  moves,
  ply,
  onSelect,
  startFen,
  result,
  readOnly,
}: {
  moves: readonly MoveRecord[];
  ply: number;
  onSelect: (ply: number) => void;
  startFen?: string;
  result?: string;
  /** Show the moves without letting the viewer jump around (used while a game or drill is live). */
  readOnly?: boolean;
}) {
  const activeRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    activeRef.current?.scrollIntoView({ block: 'nearest' });
  }, [ply]);

  // If the game starts with Black to move, the first row has an empty White cell.
  const blackStarts = startFen?.split(' ')[1] === 'b';
  const startNumber = Number(startFen?.split(' ')[5] ?? 1) || 1;
  const rows: { number: number; white?: { m: MoveRecord; ply: number }; black?: { m: MoveRecord; ply: number } }[] = [];
  moves.forEach((m, i) => {
    const idx = i + (blackStarts ? 1 : 0);
    const rowIdx = Math.floor(idx / 2);
    rows[rowIdx] ??= { number: startNumber + rowIdx };
    if (idx % 2 === 0) rows[rowIdx]!.white = { m, ply: i + 1 };
    else rows[rowIdx]!.black = { m, ply: i + 1 };
  });

  if (moves.length === 0) {
    return <p className="px-4 py-6 text-center text-sm text-muted">No moves yet. Make a move on the board to begin.</p>;
  }

  const cell = (c: { m: MoveRecord; ply: number } | undefined) =>
    c ? (
      <button
        ref={c.ply === ply ? activeRef : undefined}
        onClick={() => onSelect(c.ply)}
        disabled={readOnly}
        aria-current={c.ply === ply ? 'true' : undefined}
        className={`rounded px-2 py-1 text-left text-sm font-semibold transition ${
          c.ply === ply ? 'bg-[#4d4a45] text-ink' : readOnly ? 'text-ink/90' : 'text-ink/90 hover:bg-raise'
        }`}
      >
        {c.m.san}
      </button>
    ) : (
      <span />
    );

  return (
    <ol className="grid grid-cols-[2.5rem_1fr_1fr] gap-y-0.5 px-2 py-2" data-testid="move-list">
      {rows.map((r) => (
        <li key={r.number} className="contents">
          <span className="py-1 pr-1 text-right text-sm text-muted">{r.number}.</span>
          {cell(r.white)}
          {cell(r.black)}
        </li>
      ))}
      {result && <li className="col-span-3 py-2 text-center text-sm font-bold text-muted">{result}</li>}
    </ol>
  );
}
