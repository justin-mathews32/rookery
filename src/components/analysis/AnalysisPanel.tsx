import { Lock } from 'lucide-react';
import { EvalBar, evalLabel } from '@/components/board/EvalBar';
import type { ReplyQuality } from '@/lib/explore/mistakes';
import { ArrowsToggle } from './ArrowsToggle';
import type { AnalysisData } from './useAnalysisData';
import { MoveCheckCard } from './MoveCheckCard';
import { RecommendCard } from './RecommendCard';
import { RepliesPanel } from './RepliesPanel';

export interface AnalysisPanelProps {
  data: AnalysisData;
  /** Half-moves played to reach the position (numbers the move check). */
  ply: number;
  orientation?: 'white' | 'black';
  /** Heading of the percentages card. */
  repliesTitle?: string;
  /** Heading of the recommendation card. */
  recommendTitle?: string;
  /** Plays a move on the board; leave out where the board is not free to move (lessons, drills). */
  onPlay?: (uci: string) => void;
  /** Previews a move on the board while the pointer is over it. */
  onHover?: (uci: string | null) => void;
  onSavePunishment?: (q: ReplyQuality) => void;
  /** Hide the recommended move, with the reason shown in its place (a drill, before you have answered). */
  recommendationHidden?: string | null;
  /** Set false to skip the recommended move altogether (for example in the middle of a game being replayed). */
  showRecommendation?: boolean;
  /** Show the switch for engine and hint arrows (the Analyze screens, where they start hidden). */
  arrowsToggle?: boolean;
  /** Extra cards below (the Position tab adds "save for review"). */
  children?: React.ReactNode;
}

const noHover = () => undefined;

/**
 * The one analysis panel used in Learn, Drill and Analyze: engine evaluation, how good the last move was, how
 * often real players choose each reply, and a recommended next move with a plain-language reason.
 */
export function AnalysisPanel({
  data,
  ply,
  orientation = 'white',
  repliesTitle,
  recommendTitle,
  onPlay,
  onHover = noHover,
  onSavePunishment,
  recommendationHidden = null,
  showRecommendation = true,
  arrowsToggle = false,
  children,
}: AnalysisPanelProps) {
  const { analysis, eval: ev } = data;
  const turnName = data.turn === 'white' ? 'White' : 'Black';
  const last = data.toCheck;
  return (
    <div data-testid="analysis-panel" className="flex flex-col">
      <section
        aria-label="Engine evaluation"
        data-testid="analysis-eval"
        className="mx-3 mb-3 mt-3 rounded-card bg-panel-2 p-3"
      >
        <div className="mb-2 flex items-center justify-between text-xs">
          <h2 className="font-bold uppercase tracking-wide text-muted">Engine evaluation</h2>
          <span className="tabular-nums text-muted" data-testid="analysis-eval-text">
            {analysis.kind === 'thinking' && 'Calculating…'}
            {analysis.kind === 'error' && 'Engine unavailable'}
            {analysis.kind === 'ready' && analysis.over && 'Game over'}
            {analysis.kind === 'ready' &&
              !analysis.over &&
              ev &&
              `${evalLabel(ev.cp, ev.mate)} · depth ${analysis.depth}`}
          </span>
        </div>
        <EvalBar
          testId="panel-eval-bar"
          horizontal
          orientation={orientation}
          cp={ev?.cp ?? null}
          mate={ev?.mate ?? null}
          loading={analysis.kind === 'thinking'}
        />
        {analysis.kind === 'error' && (
          <p role="alert" className="mt-2 text-xs text-danger-text">
            {analysis.message}
          </p>
        )}
        {arrowsToggle && (
          <div className="mt-3 border-t border-line pt-3">
            <ArrowsToggle />
          </div>
        )}
      </section>

      {last && <MoveCheckCard state={data.check} san={last.san} mover={last.mover} ply={ply} />}

      <RepliesPanel
        state={data.replies}
        turn={data.turn}
        title={repliesTitle ?? `${turnName} to move: what players choose`}
        onPlay={onPlay}
        onHover={onHover}
        quality={data.quality}
        onSavePunishment={onSavePunishment}
      />

      {showRecommendation &&
        (recommendationHidden ? (
          <section
            aria-label="Best next move"
            data-testid="recommend-hidden"
            className="mx-3 mb-3 flex items-start gap-2 rounded-card bg-panel-2 p-3 text-sm text-muted"
          >
            <Lock size={16} className="mt-0.5 shrink-0" aria-hidden="true" />
            <span>{recommendationHidden}</span>
          </section>
        ) : (
          <RecommendCard
            analysis={analysis}
            rec={data.rec}
            status={data.status}
            mover={data.turn}
            bandLabel={data.bandLabel}
            title={recommendTitle ?? `Best next move for ${turnName}`}
            popularUnavailable={
              data.replies.kind === 'unavailable'
                ? data.replies.message
                : data.replies.kind === 'ready' && data.replies.view.moves.length === 0
                  ? 'no games reached this position.'
                  : null
            }
            onPlay={onPlay}
            onHover={onHover}
          />
        ))}
      {children}
    </div>
  );
}
