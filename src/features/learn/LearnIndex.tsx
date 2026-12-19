import { GraduationCap, Search, SearchX } from 'lucide-react';
import { useMemo, useState } from 'react';
import { EmptyState } from '@/components/ui/EmptyState';
import { Skeleton } from '@/components/ui/Skeleton';
import type { Opening } from '@/data/types';
import { useRepertoire } from '@/data/useRepertoire';
import { lessonProgress } from '@/lib/repertoire/lesson';
import { OpeningCard } from '@/features/openings/OpeningCard';
import { LearnStart } from './LearnStart';
import { useAllLessonProgress } from './useLessonProgress';

const GROUPS: { title: string; hint: string; pick: (o: Opening) => boolean }[] = [
  {
    title: 'As White',
    hint: 'Openings you play when you move first.',
    pick: (o) => o.side === 'white' && o.category !== 'anti-threat',
  },
  {
    title: 'As Black',
    hint: 'Your answers to 1.e4 and 1.d4.',
    pick: (o) => o.side === 'black' && o.category !== 'anti-threat',
  },
  {
    title: 'Defending against tricks',
    hint: 'Early queen attacks, gambits and common traps.',
    pick: (o) => o.category === 'anti-threat',
  },
];

export function LearnIndex() {
  const { data, error } = useRepertoire();
  const progress = useAllLessonProgress();
  const [q, setQ] = useState('');
  const matches = (o: Opening) => {
    const hay = `${o.name} ${o.eco} ${o.aliases.join(' ')}`.toLowerCase();
    return q
      .toLowerCase()
      .split(/\s+/)
      .filter(Boolean)
      .every((w) => hay.includes(w));
  };
  const groups = useMemo(
    () =>
      data ? GROUPS.map((g) => ({ ...g, list: data.openings.filter((o) => g.pick(o) && matches(o)) })) : [],
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [data, q],
  );
  const anything = groups.some((g) => g.list.length > 0);

  return (
    <div className="mx-auto max-w-6xl p-4 desk:p-8">
      <LearnStart />
      <div className="mb-6 flex flex-wrap items-center gap-4">
        <GraduationCap size={26} className="text-accent" />
        <div>
          <h1 className="text-2xl font-extrabold">Learn</h1>
          <p className="text-sm text-muted">
            Pick an opening. You will see every move, why it is played, and what to do against each reply.
          </p>
        </div>
        <label className="relative ml-auto block w-full sm:w-72">
          <span className="sr-only">Search lessons</span>
          <Search
            size={16}
            className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted"
          />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search lessons…"
            className="w-full rounded-control border border-line bg-panel py-2 pl-9 pr-3 text-sm outline-none focus:border-accent"
          />
        </label>
      </div>
      {error && (
        <p role="alert" className="text-danger-text">
          Could not load the repertoire: {error}
        </p>
      )}
      {!data && !error && (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4" aria-busy="true">
          {Array.from({ length: 8 }, (_, i) => (
            <Skeleton key={i} className="h-72 rounded-card" />
          ))}
        </div>
      )}
      {data && !anything && (
        <div className="rounded-card bg-panel shadow-card">
          <EmptyState icon={SearchX} title="No lessons match">
            Try a shorter search, like “italian” or “c50”.
          </EmptyState>
        </div>
      )}
      {groups.map(
        (g) =>
          g.list.length > 0 && (
            <section key={g.title} className="mb-8" aria-label={g.title}>
              <h2 className="text-lg font-bold">{g.title}</h2>
              <p className="mb-3 text-sm text-muted">{g.hint}</p>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                {g.list.map((o) => {
                  const p = lessonProgress(o, progress.get(o.id) ?? new Set());
                  return (
                    <OpeningCard
                      key={o.id}
                      opening={o}
                      to={`/learn/${o.id}`}
                      mastery={p.total ? p.seen / p.total : 0}
                      note={p.seen > 0 ? `${p.seen} of ${p.total} lines seen` : undefined}
                    />
                  );
                })}
              </div>
            </section>
          ),
      )}
    </div>
  );
}
