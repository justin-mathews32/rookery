import { Cpu, Lightbulb, Play, Users } from 'lucide-react';
import { MoveText } from '@/components/board/MoveText';
import { Button } from '@/components/ui/Button';
import { Skeleton } from '@/components/ui/Skeleton';
import { scoreText } from '@/lib/explore/explain';
import type { Recommendation, Suggestion } from '@/lib/explore/recommend';
import type { PositionStatus } from '@/lib/explore/status';
import type { PositionAnalysis } from './usePositionAnalysis';

function Bullets({ items }: { items: string[] }) {
  if (items.length === 0) return null;
  return (
    <ul className="mt-1 list-disc space-y-0.5 pl-5 text-sm">
      {items.map((e) => (
        <li key={e}>{e}</li>
      ))}
    </ul>
  );
}

function Pick({
  testId,
  icon,
  heading,
  s,
  mover,
  badge,
  extra,
  onPlay,
  onHover,
}: {
  testId: string;
  icon: React.ReactNode;
  heading: string;
  s: Suggestion;
  mover: 'white' | 'black';
  badge?: string;
  extra?: React.ReactNode;
  onPlay?: (uci: string) => void;
  onHover: (uci: string | null) => void;
}) {
  return (
    <div
      className="rounded-control bg-panel p-3"
      data-testid={testId}
      data-san={s.san}
      onMouseEnter={() => onHover(s.uci)}
      onMouseLeave={() => onHover(null)}
    >
      <div className="mb-1 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-muted">
        {icon} {heading}
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <span className="font-mono text-lg font-extrabold">
          {mover === 'black' ? '…' : ''}
          <MoveText san={s.san} color={mover} />
        </span>
        {badge && (
          <span className="rounded bg-accent/20 px-1.5 py-0.5 text-xs font-bold text-accent">{badge}</span>
        )}
        {s.score && (
          <span
            className="rounded bg-ink/10 px-1.5 py-0.5 font-mono text-xs"
            title="Stockfish's score, from White's point of view"
          >
            {scoreText(s.score)}
          </span>
        )}
        {onPlay && (
          <Button size="sm" variant="secondary" className="ml-auto" onClick={() => onPlay(s.uci)}>
            <Play size={13} /> Play it
          </Button>
        )}
      </div>
      {s.win !== null && (
        <div className="mt-1 text-xs text-muted">
          Winning chance for {mover === 'white' ? 'White' : 'Black'}: {Math.round(s.win)}%
        </div>
      )}
      {extra}
      {s.effects.length > 0 && (
        <>
          <div className="mt-2 text-xs font-bold uppercase tracking-wide text-accent">What it does</div>
          <Bullets items={s.effects} />
        </>
      )}
      {s.line.length > 1 && (
        <div className="mt-2 text-xs text-muted">
          Likely continuation: <span className="font-mono text-ink/80">{s.line.join(' ')}</span>
        </div>
      )}
    </div>
  );
}

/** Stockfish's top choice next to the most popular move at the chosen rating. */
export function RecommendCard({
  analysis,
  rec,
  status,
  mover,
  bandLabel,
  title,
  popularUnavailable,
  onPlay,
  onHover,
}: {
  analysis: PositionAnalysis;
  rec: Recommendation | null;
  status: PositionStatus;
  mover: 'white' | 'black';
  bandLabel: string;
  title: string;
  /** Why there is no popular move to show, when the explorer has nothing. */
  popularUnavailable: string | null;
  onPlay?: (uci: string) => void;
  onHover: (uci: string | null) => void;
}) {
  return (
    <section
      aria-label="Best next move"
      data-testid="recommend"
      className="pop-in mx-3 mb-3 rounded-card bg-panel-2 p-3"
    >
      <h2 className="mb-2 text-xs font-bold uppercase tracking-wide text-muted">{title}</h2>

      {analysis.kind === 'thinking' && (
        <div className="flex flex-col gap-1.5" aria-busy="true" data-testid="recommend-thinking">
          <p className="flex items-center gap-2 text-sm text-muted">
            <Cpu size={14} aria-hidden="true" /> Stockfish is looking at the position…
          </p>
          <Skeleton className="h-16 rounded-control" />
        </div>
      )}
      {analysis.kind === 'error' && (
        <p
          role="alert"
          data-testid="recommend-error"
          className="rounded-control bg-warn/10 p-2 text-sm text-warn"
        >
          The engine could not run ({analysis.message}). No suggestion is shown rather than a guessed one.
        </p>
      )}
      {analysis.kind === 'ready' && analysis.over && (
        <p className="text-sm text-muted">The game is over in this position.</p>
      )}

      {analysis.kind === 'ready' && rec && (
        <div className="flex flex-col gap-2">
          {status.engineOnly && (
            <p data-testid="engine-only-note" className="rounded-control bg-warn/10 p-2 text-sm text-warn">
              <b>Engine-only analysis.</b> {status.detail}
            </p>
          )}
          {rec.sameMove && rec.engine && (
            <p data-testid="agree-note" className="rounded-control bg-accent/10 p-2 text-sm text-accent">
              Stockfish and most players agree: <b className="font-mono">{rec.engine.san}</b>.
            </p>
          )}
          {rec.engine && (
            <Pick
              testId="rec-engine"
              icon={<Cpu size={13} aria-hidden="true" />}
              heading={`Stockfish's top choice · depth ${analysis.depth}`}
              s={rec.engine}
              mover={mover}
              badge="Best"
              onPlay={onPlay}
              onHover={onHover}
            />
          )}
          {!status.engineOnly && !rec.sameMove && rec.popular && (
            <Pick
              testId="rec-popular"
              icon={<Users size={13} aria-hidden="true" />}
              heading={`Most popular · ${bandLabel}`}
              s={rec.popular}
              mover={mover}
              badge={`${rec.popular.share < 0.005 ? '<1' : Math.round(rec.popular.share * 100)}% of games`}
              extra={
                <p className="mt-1 text-sm" data-testid="popular-vs-engine">
                  {rec.popularCost === null
                    ? 'Stockfish has not rated this move yet.'
                    : rec.popularCost < 2
                      ? 'Stockfish rates it about as well as its own choice.'
                      : `Stockfish thinks it gives up about ${Math.round(rec.popularCost)} points of winning chance compared with its top choice.`}
                </p>
              }
              onPlay={onPlay}
              onHover={onHover}
            />
          )}
          {!status.engineOnly && !rec.popular && popularUnavailable && (
            <p className="text-xs text-muted" data-testid="popular-unavailable">
              <Lightbulb size={12} className="mr-1 inline" aria-hidden="true" />
              Most popular move: {popularUnavailable}
            </p>
          )}
          {rec.alternatives.length > 0 && (
            <p className="text-xs text-muted" data-testid="rec-alternatives">
              Other good moves:{' '}
              {rec.alternatives.map((a, i) => (
                <span key={a.uci}>
                  {i > 0 ? ', ' : ''}
                  <button
                    type="button"
                    onClick={onPlay ? () => onPlay(a.uci) : undefined}
                    onMouseEnter={() => onHover(a.uci)}
                    onMouseLeave={() => onHover(null)}
                    className={`font-mono text-ink/90 ${onPlay ? 'hover:underline' : 'cursor-default'}`}
                  >
                    {a.san}
                    {a.score ? ` (${scoreText(a.score)})` : ''}
                  </button>
                </span>
              ))}
            </p>
          )}
        </div>
      )}
    </section>
  );
}
