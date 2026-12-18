import { ArrowRight, CheckCircle2, GitFork, RotateCcw, Target } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/Button';
import type { Opening } from '@/data/types';
import { VideoList } from '@/components/video/VideoList';

export interface SummaryProps {
  opening: Opening;
  seen: number;
  total: number;
  hasNext: boolean;
  onNext: () => void;
  onBranch: (() => void) | null;
  onRestart: () => void;
  onPractice?: () => void;
}

/** Shown at the end of every line. */
export function SummaryCard({ opening: o, seen, total, hasNext, onNext, onBranch, onRestart, onPractice }: SummaryProps) {
  return (
    <section aria-label="Line summary" data-testid="summary-card" className="mx-4 mb-4 rounded-card border border-accent/40 bg-panel-2 p-4 text-sm">
      <div className="mb-3 flex items-center gap-2 font-bold">
        <CheckCircle2 size={18} className="text-accent" /> End of this line
        <span className="ml-auto text-xs font-semibold text-muted">
          {seen} of {total} lines seen
        </span>
      </div>
      <div className="mb-3">
        <h4 className="mb-1 text-xs font-bold uppercase tracking-wide text-muted">Key ideas</h4>
        <ul className="list-disc space-y-1 pl-5">
          {o.keyIdeas.map((k) => (
            <li key={k}>{k}</li>
          ))}
        </ul>
      </div>
      <div className="mb-3">
        <h4 className="mb-1 text-xs font-bold uppercase tracking-wide text-muted">Typical plan from here</h4>
        <p className="leading-relaxed">{o.middlegamePlan}</p>
      </div>
      <div className="mb-3">
        <h4 className="mb-1 text-xs font-bold uppercase tracking-wide text-muted">Most common mistake at this level</h4>
        <p className="leading-relaxed">{o.commonMistakes[0]}</p>
      </div>
      <div className="mb-4">
        <h4 className="mb-1 text-xs font-bold uppercase tracking-wide text-muted">Related videos</h4>
        <VideoList openingId={o.id} openingName={o.name} max={2} />
      </div>
      <div className="flex flex-wrap gap-2">
        {onPractice && (
          <Button variant="primary" onClick={onPractice}>
            <Target size={16} /> Practice this line
          </Button>
        )}
        {hasNext ? (
          <Button variant={onPractice ? 'secondary' : 'primary'} onClick={onNext}>
            Next line <ArrowRight size={16} />
          </Button>
        ) : (
          <span className="flex items-center gap-1.5 rounded-control bg-accent/20 px-3 py-2 font-semibold text-accent">
            <CheckCircle2 size={16} /> You have seen every line
          </span>
        )}
        {onBranch && (
          <Button onClick={onBranch}>
            <GitFork size={16} /> Back to the last fork
          </Button>
        )}
        <Button onClick={onRestart}>
          <RotateCcw size={16} /> Restart
        </Button>
        <Link
          to={`/drill?opening=${o.id}`}
          className="inline-flex h-10 items-center gap-2 rounded-control border border-line bg-raise px-4 text-sm font-semibold hover:bg-raise-2"
        >
          <Target size={16} /> Drill it
        </Link>
      </div>
    </section>
  );
}
