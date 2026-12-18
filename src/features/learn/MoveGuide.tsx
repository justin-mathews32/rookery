import { ChevronDown, Microscope, Play } from 'lucide-react';
import { useMemo, useState } from 'react';
import { MoveText } from '@/components/board/MoveText';
import { Button } from '@/components/ui/Button';
import { Chip, type ChipTone } from '@/components/ui/Chip';
import type { FrequencyData, Side, TreeNode } from '@/data/types';
import { MOVE_KINDS, type MoveKindId } from '@/lib/chess/describeMove';
import { buildGuide, ROLE_LABEL, type GuideRow, type MoveRole } from '@/lib/repertoire/guide';
import { whoMoved } from '@/lib/repertoire/parse';

export const ROLE_TONE: Record<MoveRole, ChipTone> = {
  recommended: 'accent',
  'also-good': 'info',
  'main-reply': 'accent',
  'common-reply': 'muted',
  trap: 'warn',
  mistake: 'danger',
  'not-in-book': 'plain',
};

const ROLE_HELP: Record<MoveRole, string> = {
  recommended: 'The move your book plays here.',
  'also-good': 'Another sound move that is in your book.',
  'main-reply': 'The opponent reply your book follows first.',
  'common-reply': 'Another opponent reply your book covers.',
  trap: 'A move that can start a known trap.',
  mistake: 'A move you could play but should not. Drill rejects it.',
  'not-in-book': 'Players choose it, but your book has no prepared answer.',
};

type Filter = 'all' | 'book' | 'unknown' | MoveKindId;

/** Color of the arrow shown on the board while a row is hovered. */
export function previewBrush(role: MoveRole): string {
  if (role === 'mistake') return 'red';
  if (role === 'not-in-book') return 'yellow';
  if (role === 'recommended' || role === 'main-reply') return 'green';
  return 'blue';
}

/**
 * Every move available from this position: your book's moves and the other moves real players choose, with
 * the type of each move, how likely it is, and a plain-language explanation. Click a row for the details.
 */
export function MoveGuide({
  node,
  side,
  freq,
  onPick,
  onHover,
  onAnalyze,
}: {
  node: TreeNode;
  side: Side;
  freq: FrequencyData | null;
  onPick: (n: TreeNode) => void;
  onHover: (row: GuideRow | null) => void;
  onAnalyze: (fen: string) => void;
}) {
  const guide = useMemo(() => buildGuide(node, side, freq), [node, side, freq]);
  const [filter, setFilter] = useState<Filter>('all');
  const [open, setOpen] = useState<string | null>(null);
  // The list is long, so it starts folded: the quick picks above already cover the moves in your book.
  const [shown, setShown] = useState(false);

  const kindCounts = useMemo(() => {
    const m = new Map<MoveKindId, number>();
    for (const r of guide.rows) for (const k of r.kinds) m.set(k.id, (m.get(k.id) ?? 0) + 1);
    return [...m.entries()].sort((a, b) => b[1] - a[1]);
  }, [guide.rows]);
  const rolesPresent = useMemo(() => [...new Set(guide.rows.map((r) => r.role))], [guide.rows]);

  if (guide.rows.length === 0) return null;
  const bookCount = guide.rows.filter((r) => r.book).length;
  const unknownCount = guide.rows.length - bookCount;
  const rows = guide.rows.filter((r) => {
    if (filter === 'all') return true;
    if (filter === 'book') return !!r.book;
    if (filter === 'unknown') return !r.book;
    return r.kinds.some((k) => k.id === filter);
  });
  const max = Math.max(...guide.rows.map((r) => r.share ?? 0), 0.0001);
  const mover = whoMoved(node.ply + 1);
  const moverName = mover === 'white' ? 'White' : 'Black';

  const filterBtn = (id: Filter, label: string, count: number) => (
    <button
      key={id}
      onClick={() => setFilter(id)}
      aria-pressed={filter === id}
      className={`rounded-full px-2.5 py-1 text-xs font-semibold transition ${filter === id ? 'bg-accent text-accent-ink' : 'bg-panel-2 text-muted hover:bg-raise hover:text-ink'}`}
    >
      {label} <span className="opacity-70">{count}</span>
    </button>
  );

  return (
    <section aria-label="All moves here" data-testid="move-guide" className="px-4 pb-4">
      <button
        onClick={() => setShown(!shown)}
        aria-expanded={shown}
        data-testid="guide-toggle"
        className="mb-1 flex w-full items-center gap-2 rounded-control bg-panel-2 px-3 py-2.5 text-left hover:bg-raise"
      >
        <span className="flex-1 text-sm font-bold">
          See every {moverName} move here{' '}
          <span className="font-normal text-muted">· {guide.rows.length}</span>
        </span>
        <span className="text-xs text-muted">{shown ? 'Hide' : 'Show'}</span>
        <ChevronDown
          size={16}
          className={`text-muted transition ${shown ? 'rotate-180' : ''}`}
          aria-hidden="true"
        />
      </button>
      {shown && (
        <>
          <p className="mb-2 mt-2 text-xs text-muted">
            {guide.total
              ? `How often players rated about 1000–1200 chose each move, from ${guide.total.toLocaleString()} games. `
              : 'No popularity numbers for this position. '}
            Tap a move for the explanation.
          </p>

          <div className="mb-2 flex flex-wrap gap-1.5" role="group" aria-label="Filter moves">
            {filterBtn('all', 'All', guide.rows.length)}
            {bookCount > 0 && unknownCount > 0 && filterBtn('book', 'In your book', bookCount)}
            {unknownCount > 0 && bookCount > 0 && filterBtn('unknown', 'Not in book', unknownCount)}
            {kindCounts.map(([id, n]) => filterBtn(id, MOVE_KINDS[id].label, n))}
          </div>

          <ul className="flex flex-col gap-1.5">
            {rows.map((r) => {
              const expanded = open === r.san;
              const pct =
                r.share !== null ? (r.share < 0.01 ? '<1' : String(Math.round(r.share * 100))) : null;
              return (
                <li key={r.san} data-testid="guide-row" data-san={r.san} data-role={r.role}>
                  <div
                    className={`relative overflow-hidden rounded-control bg-panel-2 transition ${expanded ? 'ring-1 ring-line' : 'hover:bg-raise'}`}
                    onMouseEnter={() => onHover(r)}
                    onMouseLeave={() => onHover(null)}
                  >
                    {pct !== null && (
                      <span
                        aria-hidden="true"
                        className="absolute inset-y-0 left-0 bg-ink/[0.07]"
                        style={{ width: `${Math.max(2, ((r.share ?? 0) / max) * 100)}%` }}
                      />
                    )}
                    <button
                      onClick={() => setOpen(expanded ? null : r.san)}
                      onFocus={() => onHover(r)}
                      onBlur={() => onHover(null)}
                      aria-expanded={expanded}
                      className="relative flex w-full flex-wrap items-center gap-x-2 gap-y-1 px-3 py-2 text-left"
                    >
                      <span className="font-mono text-sm font-bold">
                        {mover === 'black' ? '…' : ''}
                        <MoveText san={r.san} color={mover} />
                      </span>
                      <Chip tone={ROLE_TONE[r.role]}>{ROLE_LABEL[r.role]}</Chip>
                      {r.kinds.map((k) => (
                        <Chip key={k.id} tone="muted" title={k.help}>
                          {k.label}
                        </Chip>
                      ))}
                      {pct !== null && (
                        <span
                          className="ml-auto text-sm font-semibold tabular-nums"
                          title={r.games ? `${r.games.toLocaleString()} games` : undefined}
                        >
                          {pct}%
                        </span>
                      )}
                      <ChevronDown
                        size={14}
                        className={`text-muted transition ${expanded ? 'rotate-180' : ''}`}
                        aria-hidden="true"
                      />
                    </button>
                    {expanded ? (
                      <div
                        className="relative border-t border-line/60 px-3 py-2 text-sm"
                        data-testid="guide-detail"
                      >
                        <p className="leading-relaxed">{r.explanation}</p>
                        {r.plan && (
                          <p className="mt-2 rounded-control bg-accent/10 p-2 leading-relaxed">
                            <span className="font-bold text-accent">What to do next: </span>
                            {r.plan}
                          </p>
                        )}
                        <ul className="mt-2 space-y-0.5 text-xs text-muted">
                          {r.kinds.map((k) => (
                            <li key={k.id}>
                              <span className="font-semibold text-ink/80">{k.label}:</span> {k.help}
                            </li>
                          ))}
                        </ul>
                        <div className="mt-2 flex flex-wrap gap-2">
                          {r.book ? (
                            <Button size="sm" variant="primary" onClick={() => onPick(r.book!)}>
                              <Play size={14} /> Play this move
                            </Button>
                          ) : null}
                          <Button size="sm" variant="secondary" onClick={() => onAnalyze(r.fenAfter)}>
                            <Microscope size={14} /> Analyze it
                          </Button>
                        </div>
                      </div>
                    ) : (
                      <p className="relative line-clamp-2 px-3 pb-2 text-xs text-muted">{r.explanation}</p>
                    )}
                  </div>
                </li>
              );
            })}
            {rows.length === 0 && (
              <li className="py-3 text-center text-sm text-muted">No moves of that type here.</li>
            )}
          </ul>

          <details className="mt-3 rounded-control bg-panel-2 px-3 py-2 text-xs text-muted">
            <summary className="cursor-pointer font-semibold text-ink/80">What do the labels mean?</summary>
            <ul className="mt-2 space-y-1.5">
              {rolesPresent.map((role) => (
                <li key={role}>
                  <Chip tone={ROLE_TONE[role]}>{ROLE_LABEL[role]}</Chip>{' '}
                  <span className="ml-1">{ROLE_HELP[role]}</span>
                </li>
              ))}
              {kindCounts.map(([id]) => (
                <li key={id}>
                  <Chip tone="muted">{MOVE_KINDS[id].label}</Chip>{' '}
                  <span className="ml-1">{MOVE_KINDS[id].help}</span>
                </li>
              ))}
            </ul>
          </details>
        </>
      )}
    </section>
  );
}
