import { useMemo } from 'react';
import type { PvLine } from '@/engine/types';
import { formatPv } from '@/lib/chess/pv';
import { evalLabel } from './EvalBar';

export function scoreText(line: PvLine): string {
  const { score } = line;
  if (score.kind === 'mate') return `${score.value > 0 ? '' : '-'}M${Math.abs(score.value)}`;
  const v = score.value / 100;
  return `${v > 0 ? '+' : v < 0 ? '−' : ''}${Math.abs(v).toFixed(1)}`;
}

export function EngineLines({
  fen,
  lines,
  depth,
  searching,
  multiPv,
  onPlayMove,
  error,
}: {
  fen: string;
  lines: PvLine[];
  depth: number;
  searching: boolean;
  multiPv: number;
  onPlayMove?: (uci: string) => void;
  error?: string | null;
}) {
  const formatted = useMemo(() => lines.map((l) => ({ line: l, pv: formatPv(fen, l.pv, 12) })), [fen, lines]);
  const rows = Array.from({ length: multiPv }, (_, i) => formatted[i]);
  return (
    <div className="border-b border-line" data-testid="engine-lines">
      <div className="flex items-center justify-between px-3 pt-2 text-xs text-muted">
        <span className="font-semibold">Stockfish 19 (lite)</span>
        <span>{error ? 'engine error' : lines.length ? `depth ${depth}${searching ? '…' : ''}` : searching ? 'thinking…' : ''}</span>
      </div>
      {error && <p className="px-3 py-2 text-sm text-danger-text">{error}</p>}
      <ol className="py-1">
        {rows.map((r, i) => (
          <li key={i} className="flex items-start gap-2 px-3 py-1.5">
            {r ? (
              <>
                <span
                  className={`mt-0.5 w-14 shrink-0 rounded px-1.5 py-0.5 text-center text-xs font-bold tabular-nums ${
                    r.line.score.kind === 'mate' ? (r.line.score.value > 0 ? 'bg-eval-white text-eval-white-ink' : 'bg-eval-black text-eval-black-ink') : r.line.score.value >= 0 ? 'bg-eval-white text-eval-white-ink' : 'bg-eval-black text-eval-black-ink'
                  }`}
                  data-testid="line-score"
                >
                  {scoreText(r.line)}
                </span>
                <button
                  className="min-w-0 flex-1 truncate text-left text-sm text-ink/90 hover:text-accent"
                  title="Play the first move of this line"
                  onClick={() => r.line.pv[0] && onPlayMove?.(r.line.pv[0])}
                >
                  {r.pv.text}
                </button>
              </>
            ) : (
              <>
                <span className="skeleton mt-0.5 h-5 w-14 shrink-0" aria-hidden="true" />
                <span className="skeleton mt-0.5 h-5 flex-1" aria-hidden="true" />
              </>
            )}
          </li>
        ))}
      </ol>
    </div>
  );
}

export { evalLabel };
