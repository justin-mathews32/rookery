import { Award, Clock, RotateCcw, Target, TrendingUp } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/Button';
import { accuracy } from '@/lib/drill/run';
import type { SessionOutcome } from './DrillSession';

function fmtTime(s: number): string {
  const m = Math.floor(s / 60);
  return m > 0 ? `${m}m ${s % 60}s` : `${s}s`;
}

export function summarize(o: SessionOutcome) {
  const lineResults = o.results.filter((r) => r.kind === 'line' || r.kind === 'trap');
  const correct = o.results.reduce((n, r) => n + r.correctFirstTry, 0);
  const moves = o.results.reduce((n, r) => n + r.userMoves, 0);
  return {
    accuracy: accuracy(correct, moves),
    mastered: lineResults.filter((r) => r.mastered).length,
    toReview: o.results.filter((r) => r.grade < 4),
    perfect: o.results.filter((r) => r.grade === 5).length,
    seconds: o.results.reduce((n, r) => n + r.seconds, 0),
  };
}

export function DrillSummary({ outcome, onAgain, onBack }: { outcome: SessionOutcome; onAgain: () => void; onBack: () => void }) {
  const s = summarize(outcome);
  const stat = (icon: React.ReactNode, value: string, label: string, testId: string) => (
    <div className="rounded-card bg-panel-2 p-4 text-center" data-testid={testId}>
      <div className="mb-1 flex justify-center text-accent">{icon}</div>
      <div className="text-2xl font-extrabold tabular-nums">{value}</div>
      <div className="text-xs text-muted">{label}</div>
    </div>
  );
  return (
    <div className="mx-auto max-w-3xl p-4 desk:p-8" data-testid="drill-summary">
      <h1 className="mb-1 text-2xl font-extrabold">Session complete</h1>
      <p className="mb-6 text-sm text-muted">{outcome.title}</p>
      <div className="mb-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
        {stat(<Target size={22} />, `${Math.round(s.accuracy * 100)}%`, 'accuracy (first-try moves)', 'stat-accuracy')}
        {stat(<Award size={22} />, String(s.mastered), 'lines mastered', 'stat-mastered')}
        {stat(<TrendingUp size={22} />, String(s.toReview.length), 'to review', 'stat-review')}
        {stat(<Clock size={22} />, fmtTime(s.seconds), 'time spent', 'stat-time')}
      </div>

      <section className="mb-6 rounded-card bg-panel p-4 shadow-card">
        <h2 className="mb-3 font-bold">Results</h2>
        <ul className="divide-y divide-line">
          {outcome.results.map((r, i) => (
            <li key={i} className="flex items-center gap-3 py-2 text-sm">
              <span className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-bold ${r.grade >= 4 ? 'bg-accent/20 text-accent' : r.grade >= 3 ? 'bg-warn/20 text-warn' : 'bg-danger/20 text-danger-text'}`}>
                {r.grade}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate font-semibold">{r.label}</span>
                <span className="block truncate font-mono text-xs text-muted">{r.line}</span>
              </span>
              <span className="shrink-0 text-xs text-muted">
                {r.mistakes === 0 ? 'clean' : `${r.mistakes} mistake${r.mistakes === 1 ? '' : 's'}`}
                {r.nextIntervalDays !== null && ` · next in ${r.nextIntervalDays}d`}
              </span>
            </li>
          ))}
        </ul>
      </section>

      <div className="flex flex-wrap gap-2">
        <Button variant="primary" onClick={onAgain}>
          <RotateCcw size={16} /> Drill again
        </Button>
        <Button onClick={onBack}>Back to drills</Button>
        <Link to="/progress" className="inline-flex h-10 items-center rounded-control px-4 text-sm font-semibold text-muted hover:bg-raise hover:text-ink">
          See my progress
        </Link>
      </div>
    </div>
  );
}
