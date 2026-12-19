import { Cpu, Info, Target, TrendingDown, Users } from 'lucide-react';
import { ClassBadge } from '@/features/review/ClassBadge';
import { MoveText } from '@/components/board/MoveText';
import { Skeleton } from '@/components/ui/Skeleton';
import type { MoveCheckState } from './useMoveCheck';

/** Stockfish's verdict on the move just played, how common it is, and why, in plain words. */
export function MoveCheckCard({
  state,
  san,
  mover,
  ply,
}: {
  state: MoveCheckState;
  san: string;
  mover: 'white' | 'black';
  ply: number;
}) {
  const num = Math.ceil(ply / 2);
  return (
    <section
      aria-label="Move check"
      data-testid="move-check"
      className="pop-in mx-3 mb-3 rounded-card bg-panel-2 p-3 text-sm"
    >
      <div className="mb-2 flex items-center gap-2">
        <span className="text-xs font-bold uppercase tracking-wide text-muted">
          {mover === 'white' ? 'White' : 'Black'} played{' '}
          <span className="font-mono normal-case text-ink">
            {num}
            {mover === 'white' ? '.' : '...'} <MoveText san={san} color={mover} />
          </span>
        </span>
      </div>

      {state.kind === 'thinking' && (
        <div className="flex flex-col gap-1.5" aria-busy="true" data-testid="move-check-thinking">
          <p className="flex items-center gap-2 text-muted">
            <Cpu size={14} aria-hidden="true" /> Stockfish is checking the move…
          </p>
          <Skeleton className="h-4 w-3/4 rounded" />
          <Skeleton className="h-4 w-1/2 rounded" />
        </div>
      )}

      {state.kind === 'error' && (
        <p role="alert" data-testid="move-check-error" className="rounded-control bg-warn/10 p-2 text-warn">
          The engine could not check this move ({state.message}). No evaluation is shown rather than a guessed
          one.
        </p>
      )}

      {state.kind === 'ready' && (
        <div data-testid="move-check-ready" data-class={state.analysis.classification}>
          <div className="mb-2 flex items-center gap-2">
            <ClassBadge c={state.analysis.classification} size={26} />
            <span className="text-base font-extrabold" data-testid="move-check-label">
              {state.explanation.label}
            </span>
            <span className="ml-auto text-xs text-muted" title="How much Stockfish searched">
              depth {state.depth}
            </span>
          </div>
          <p className="mb-2 leading-relaxed">{state.explanation.verdict}</p>

          <div className="mb-2 flex items-center gap-2 text-xs text-muted" data-testid="move-check-win">
            <Target size={13} aria-hidden="true" />
            Winning chance for {mover === 'white' ? 'White' : 'Black'}: best move{' '}
            {Math.round(state.explanation.win.before)}% · this move {Math.round(state.explanation.win.after)}%
          </div>

          {state.explanation.aims.length > 0 && (
            <div className="mb-2">
              <h3 className="mb-0.5 text-xs font-bold uppercase tracking-wide text-accent">
                What it aims to do
              </h3>
              <ul className="list-disc space-y-0.5 pl-5" data-testid="move-check-aims">
                {state.explanation.aims.map((a) => (
                  <li key={a}>{a}</li>
                ))}
              </ul>
            </div>
          )}

          {state.explanation.givesUp.length > 0 && (
            <div className="mb-2">
              <h3 className="mb-0.5 flex items-center gap-1 text-xs font-bold uppercase tracking-wide text-warn">
                <TrendingDown size={12} aria-hidden="true" /> What it gives up
              </h3>
              <ul className="list-disc space-y-0.5 pl-5" data-testid="move-check-gives-up">
                {state.explanation.givesUp.map((a) => (
                  <li key={a}>{a}</li>
                ))}
              </ul>
            </div>
          )}

          {state.explanation.preferred && (
            <p className="mb-2 leading-relaxed">{state.explanation.preferred}</p>
          )}

          <p className="flex gap-1.5 text-xs text-muted" data-testid="move-check-popularity">
            <Users size={13} className="mt-0.5 shrink-0" aria-hidden="true" />
            {state.explanation.popularity}
          </p>
          <p className="mt-2 flex gap-1.5 text-xs text-muted">
            <Info size={12} className="mt-0.5 shrink-0" aria-hidden="true" />
            The wording is generated from the position and Stockfish’s numbers; it is a guide, not a lesson
            written by a coach.
          </p>
        </div>
      )}
    </section>
  );
}
