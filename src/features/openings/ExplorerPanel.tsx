import type { Square } from 'chess.js';
import { useEffect, useMemo, useState } from 'react';
import { useStore } from 'zustand';
import { Skeleton } from '@/components/ui/Skeleton';
import { loadCatalog, nameForMoves, continuations, type Catalog } from '@/lib/catalog';
import { viewedFen, type GameStore } from '@/stores/gameStore';

/** Named openings that continue from the position on the board. Click one to play it. */
export function ExplorerPanel({ store }: { store: GameStore }) {
  const [cat, setCat] = useState<Catalog | null>(null);
  const [error, setError] = useState(false);
  useEffect(() => {
    let alive = true;
    loadCatalog().then((c) => alive && setCat(c)).catch(() => alive && setError(true));
    return () => {
      alive = false;
    };
  }, []);

  const startFen = useStore(store, (s) => s.startFen);
  const moves = useStore(store, (s) => s.moves);
  const ply = useStore(store, (s) => s.ply);
  const fen = viewedFen({ startFen, moves, ply });
  const uci = useMemo(() => moves.slice(0, ply).map((m) => m.uci), [moves, ply]);
  const standardStart = startFen.startsWith('rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w');

  const here = useMemo(() => (cat && standardStart ? nameForMoves(cat, uci, fen) : null), [cat, uci, fen, standardStart]);
  const next = useMemo(() => (cat && standardStart ? continuations(cat, uci, fen) : []), [cat, uci, fen, standardStart]);

  if (!standardStart) return <p className="p-4 text-sm text-muted">The explorer works from the standard starting position.</p>;
  if (error) return <p className="p-4 text-sm text-danger-text">Could not load the opening catalog.</p>;
  if (!cat)
    return (
      <div className="flex flex-col gap-2 p-4" aria-busy="true">
        <Skeleton className="h-6 w-2/3" />
        {Array.from({ length: 6 }, (_, i) => (
          <Skeleton key={i} className="h-10 w-full" />
        ))}
      </div>
    );

  return (
    <div className="p-3" data-testid="explorer">
      <div className="mb-3 rounded-control bg-panel-2 p-3">
        <div className="text-xs uppercase tracking-wide text-muted">Current position</div>
        <div className="font-semibold" data-testid="explorer-name">
          {here ? (
            <>
              <span className="mr-2 rounded bg-raise px-1.5 py-0.5 text-xs text-muted">{here.eco}</span>
              {here.name}
            </>
          ) : uci.length === 0 ? (
            'Starting position'
          ) : (
            <span className="text-muted">No named opening</span>
          )}
        </div>
      </div>
      {next.length === 0 ? (
        <p className="py-4 text-center text-sm text-muted">No named openings continue from here.</p>
      ) : (
        <ul className="flex flex-col gap-1">
          {next.slice(0, 40).map((c) => (
            <li key={c.uci}>
              <button
                onClick={() => store.getState().makeMove(c.uci.slice(0, 2) as Square, c.uci.slice(2, 4) as Square, c.uci[4] as never)}
                className="flex w-full items-center gap-3 rounded-control px-3 py-2 text-left transition hover:bg-raise"
              >
                <span className="w-14 shrink-0 font-mono text-sm font-bold">{c.san}</span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm">{c.name}</span>
                  <span className="text-xs text-muted">
                    {c.eco} · {c.lines} named {c.lines === 1 ? 'line' : 'lines'}
                    {c.exact ? '' : ' below'}
                  </span>
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
