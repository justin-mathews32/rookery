import { GitFork } from 'lucide-react';
import type { Opening } from '@/data/types';
import { MoveText } from '@/components/board/MoveText';
import { whoMoved } from '@/lib/repertoire/parse';
import { breadcrumb } from '@/lib/repertoire/lesson';

/** The path through the tree. Click any move to go back to that point; forks are marked. */
export function Breadcrumb({
  opening,
  path,
  onGo,
}: {
  opening: Opening;
  path: string[];
  onGo: (path: string[]) => void;
}) {
  const crumbs = breadcrumb(opening, path);
  return (
    <nav
      aria-label="Path through the opening"
      className="flex flex-wrap items-center gap-x-1 gap-y-1 px-4 py-2 text-sm"
      data-testid="breadcrumb"
    >
      <button
        onClick={() => onGo([])}
        className="rounded px-1.5 py-0.5 text-xs font-semibold text-muted hover:bg-raise hover:text-ink"
      >
        Start
      </button>
      {crumbs.map((c, i) => {
        const white = whoMoved(c.ply) === 'white';
        const last = i === crumbs.length - 1;
        return (
          <span key={c.path.join(' ')} className="flex items-center">
            <button
              onClick={() => onGo(c.path)}
              aria-current={last ? 'step' : undefined}
              className={`rounded px-1.5 py-0.5 font-mono ${last ? 'bg-raise font-bold text-ink' : 'text-ink/80 hover:bg-raise'}`}
            >
              {white ? `${Math.ceil(c.ply / 2)}.` : ''}
              {!white && i === 0 ? `${Math.ceil(c.ply / 2)}...` : ''}
              <MoveText san={c.san} color={white ? 'white' : 'black'} />
            </button>
            {c.fork && (
              <GitFork
                size={12}
                className="ml-0.5 text-accent"
                aria-label="Branching point: other moves were possible here"
              />
            )}
          </span>
        );
      })}
    </nav>
  );
}
