import { Play } from 'lucide-react';
import { Link } from 'react-router-dom';
import { MiniBoard } from '@/components/board/MiniBoard';
import { MasteryRing } from '@/components/ui/MasteryRing';
import type { Opening } from '@/data/types';
import { mainLinePath } from '@/lib/repertoire/tree';

export function mainLineEndFen(o: Opening): string {
  let n = o.tree;
  while (n.children[0]) n = n.children[0];
  return n.fen;
}

const TAG_STYLE: Record<string, string> = {
  aggressive: 'bg-tag-aggressive text-tag-aggressive-ink',
  solid: 'bg-tag-solid text-tag-solid-ink',
  trappy: 'bg-tag-trappy text-tag-trappy-ink',
  positional: 'bg-tag-positional text-tag-positional-ink',
};

export function OpeningCard({ opening: o, mastery, to, note, hasVideo }: { opening: Opening; mastery: number; to?: string; note?: string; hasVideo?: boolean }) {
  const moves = mainLinePath(o.tree).slice(0, 4).join(' ');
  return (
    <Link
      to={to ?? `/openings/${o.id}`}
      data-testid="opening-card"
      className="group flex flex-col overflow-hidden rounded-card bg-panel shadow-card transition hover:-translate-y-0.5 hover:bg-panel-2"
    >
      <div className="p-3 pb-0">
        <MiniBoard fen={mainLineEndFen(o)} orientation={o.side} />
      </div>
      <div className="flex flex-1 flex-col gap-2 p-3">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <h3 className="line-clamp-2 font-bold leading-tight group-hover:text-accent">{o.name}</h3>
            <div className="mt-0.5 text-xs text-muted">
              {o.eco} · as {o.side === 'white' ? 'White' : 'Black'} · {moves}
            </div>
            {note && <div className="mt-0.5 text-xs font-semibold text-accent">{note}</div>}
          </div>
          <MasteryRing value={mastery} />
        </div>
        <div className="mt-auto flex flex-wrap items-center gap-1.5">
          {o.tags.map((t) => (
            <span key={t} className={`rounded-full px-2 py-0.5 text-xs font-semibold ${TAG_STYLE[t]}`}>
              {t}
            </span>
          ))}
          {hasVideo && (
            <span className="flex items-center gap-1 rounded-full bg-raise px-2 py-0.5 text-xs font-semibold text-muted" title="Has a GothamChess video">
              <Play size={10} fill="currentColor" /> video
            </span>
          )}
          <span className="ml-auto flex gap-0.5" role="img" aria-label={`Difficulty ${o.difficulty} of 3`} title={`Difficulty ${o.difficulty}/3`}>
            {[1, 2, 3].map((d) => (
              <span key={d} className={`h-1.5 w-3 rounded-full ${d <= o.difficulty ? 'bg-accent' : 'bg-line'}`} />
            ))}
          </span>
        </div>
      </div>
    </Link>
  );
}
