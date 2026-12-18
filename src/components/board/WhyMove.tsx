import { Lightbulb, Target } from 'lucide-react';
import { useMemo } from 'react';
import type { TreeNode } from '@/data/types';
import { moveEffects } from '@/lib/chess/moveEffects';
import { MoveText } from './MoveText';

/**
 * The reason for a book move, shown wherever the app tells you which move to play: why the author recommends
 * it, and what it concretely accomplishes on the board (computed from the position, so it is always accurate).
 * `fen` is the position the move is played from.
 */
export function WhyMove({ fen, node, className = '' }: { fen: string; node: TreeNode; className?: string }) {
  const effects = useMemo(() => moveEffects(fen, node.san), [fen, node.san]);
  return (
    <div className={`pop-in rounded-control bg-ink/[0.06] p-3 text-sm ${className}`} data-testid="why-move">
      <div className="mb-1 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-accent">
        <Lightbulb size={13} aria-hidden="true" /> Why{' '}
        <MoveText
          san={node.san}
          color={fen.split(' ')[1] === 'b' ? 'black' : 'white'}
          className="normal-case"
        />
      </div>
      <p className="leading-relaxed text-ink">{node.comment}</p>
      {effects.length > 0 && (
        <>
          <div className="mb-1 mt-3 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-accent">
            <Target size={13} aria-hidden="true" /> What it accomplishes
          </div>
          <ul className="space-y-1 text-ink/90" data-testid="move-effects">
            {effects.map((e) => (
              <li key={e} className="flex gap-2 leading-relaxed">
                <span
                  aria-hidden="true"
                  className="mt-[0.45em] h-1.5 w-1.5 shrink-0 rounded-full bg-accent"
                />
                <span>{e}</span>
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}
