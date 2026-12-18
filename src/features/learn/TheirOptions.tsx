import { Ban, Zap } from 'lucide-react';
import type { TreeNode } from '@/data/types';
import { MoveText } from '@/components/board/MoveText';
import { WhyMove } from '@/components/board/WhyMove';
import { whoMoved } from '@/lib/repertoire/parse';

const firstSentence = (t: string) => {
  const m = /^(.*?[.!?])(\s|$)/.exec(t);
  return m?.[1] ?? t;
};

function MoveLabel({ n }: { n: TreeNode }) {
  const color = whoMoved(n.ply);
  return (
    <>
      {color === 'black' ? '…' : ''}
      <MoveText san={n.san} color={color} />
    </>
  );
}

/** The opponent's common replies at this point, with frequency bars when popularity data exists. */
export function TheirOptions({ options, onPick }: { options: TreeNode[]; onPick: (n: TreeNode) => void }) {
  const hasFreq = options.some((o) => o.frequency !== undefined && o.frequency > 0);
  const max = Math.max(...options.map((o) => o.frequency ?? 0), 0.0001);
  return (
    <section aria-label="Their options" data-testid="their-options" className="px-4 pb-4">
      <h3 className="mb-1 text-xs font-bold uppercase tracking-wide text-muted">Their options</h3>
      <p className="mb-2 text-xs text-muted">
        {options.length === 1
          ? 'Black usually plays this.'
          : hasFreq
            ? 'How often players at your level choose each reply. Click one to see what to do.'
            : 'The usual replies, most standard first. Click one to see what to do.'}
      </p>
      <ul className="flex flex-col gap-1.5">
        {options.map((o) => {
          const pct = o.frequency !== undefined ? Math.round(o.frequency * 100) : null;
          return (
            <li key={o.san}>
              <button
                onClick={() => onPick(o)}
                className="group relative w-full overflow-hidden rounded-control bg-panel-2 px-3 py-2 text-left transition hover:bg-raise"
              >
                {hasFreq && pct !== null && (
                  <span
                    aria-hidden="true"
                    className="absolute inset-y-0 left-0 bg-accent/20 transition-[width]"
                    style={{ width: `${Math.max(2, ((o.frequency ?? 0) / max) * 100)}%` }}
                  />
                )}
                <span className="relative flex items-center gap-2">
                  <span className="font-mono text-sm font-bold">
                    <MoveLabel n={o} />
                  </span>
                  {o.trap && (
                    <span className="flex items-center gap-1 rounded bg-warn/20 px-1.5 py-0.5 text-xs font-bold uppercase text-warn">
                      <Zap size={10} /> trap
                    </span>
                  )}
                  {hasFreq && pct !== null && (
                    <span className="ml-auto text-sm font-semibold tabular-nums">{pct}%</span>
                  )}
                </span>
                <span className="relative mt-0.5 block text-xs text-muted">{firstSentence(o.comment)}</span>
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

/** Your own move choices: the recommended move first, other good options, and moves to avoid. */
export function YourMove({ options, onPick, fen }: { options: TreeNode[]; onPick: (n: TreeNode) => void; fen: string }) {
  const good = options.filter((o) => !o.avoid);
  const bad = options.filter((o) => o.avoid);
  const [best, ...others] = good;
  return (
    <section aria-label="Your move" data-testid="your-move" className="px-4 pb-4">
      <h3 className="mb-2 text-xs font-bold uppercase tracking-wide text-muted">Your move</h3>
      {best && (
        <button
          onClick={() => onPick(best)}
          className="mb-1.5 flex w-full items-center gap-2 rounded-control bg-accent px-3 py-2.5 text-left font-bold text-accent-ink shadow-btn hover:bg-accent-hover"
        >
          <span className="font-mono text-base">
            <MoveLabel n={best} />
          </span>
          <span className="text-sm font-semibold opacity-80">Play the recommended move</span>
        </button>
      )}
      {best && <WhyMove fen={fen} node={best} className="mb-2" />}
      {others.map((o) => (
        <button
          key={o.san}
          onClick={() => onPick(o)}
          className="mb-1.5 flex w-full items-center gap-2 rounded-control bg-panel-2 px-3 py-2 text-left hover:bg-raise"
        >
          <span className="font-mono text-sm font-bold">
            <MoveLabel n={o} />
          </span>
          <span className="text-xs text-muted">Also good — {firstSentence(o.comment)}</span>
        </button>
      ))}
      {bad.map((o) => (
        <button
          key={o.san}
          onClick={() => onPick(o)}
          className="mb-1.5 flex w-full items-center gap-2 rounded-control border border-danger/40 bg-danger/10 px-3 py-2 text-left hover:bg-danger/20"
        >
          <Ban size={14} className="text-danger-text" />
          <span className="font-mono text-sm font-bold">
            <MoveLabel n={o} />
          </span>
          <span className="text-xs text-muted">Not recommended — see what happens</span>
        </button>
      ))}
    </section>
  );
}
