import { ArrowRight, BookOpen, Flame, GraduationCap, Layers, Play, RotateCcw, Swords, Target, TriangleAlert } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Skeleton } from '@/components/ui/Skeleton';
import { useRepertoire } from '@/data/useRepertoire';
import { db, type ActivityRow } from '@/db/db';
import { getAllCards } from '@/db/srsRepo';
import { getAllLessonProgress } from '@/db/progressRepo';
import { useDueQueue } from '@/features/drill/useDueQueue';
import { useWeakLines } from '@/features/drill/useWeakLines';
import { queueSize } from '@/lib/drill/queue';
import { continueLesson, isFirstVisit, starterOpening, type LessonRow } from '@/lib/home';
import { computeStreak, dayKey } from '@/lib/progress';
import type { SrsCard } from '@/lib/srs/scheduler';

function useHomeData() {
  const [state, setState] = useState<{ rows: LessonRow[]; cards: SrsCard[]; activity: ActivityRow[] } | null>(null);
  useEffect(() => {
    let alive = true;
    Promise.all([
      db.lessonProgress.toArray().catch(() => []),
      getAllCards(),
      db.activity.toArray().catch(() => [] as ActivityRow[]),
      getAllLessonProgress(),
    ]).then(([rows, cards, activity]) => {
      if (alive) setState({ rows, cards, activity });
    });
    return () => {
      alive = false;
    };
  }, []);
  return state;
}

const STEPS = [
  { icon: GraduationCap, title: 'Learn', text: 'Step through a line. Every move says why it is played and what it does.' },
  { icon: Target, title: 'Practice', text: 'Play the moves yourself. Wrong moves are explained and you try again.' },
  { icon: RotateCcw, title: 'Review', text: 'The site brings back the lines you miss, right when you are about to forget them.' },
];

function Tile({ to, icon, title, text, testId }: { to: string; icon: React.ReactNode; title: string; text: string; testId?: string }) {
  return (
    <Link to={to} data-testid={testId} className="group flex items-start gap-3 rounded-xl bg-panel p-4 shadow-card transition hover:bg-panel-2">
      <span className="rounded-lg bg-raise p-2 text-accent">{icon}</span>
      <span className="min-w-0 flex-1">
        <span className="block font-bold">{title}</span>
        <span className="block text-sm text-muted">{text}</span>
      </span>
      <ArrowRight size={18} className="mt-1 text-muted transition group-hover:translate-x-0.5 group-hover:text-ink" aria-hidden="true" />
    </Link>
  );
}

/** The first screen: where to start for a newcomer, and what to do today for someone who is back. */
export function HomePage() {
  const { data: rep } = useRepertoire();
  const home = useHomeData();
  const { queue } = useDueQueue();
  const weak = useWeakLines(0);

  const view = useMemo(() => {
    if (!rep || !home) return null;
    const active = new Set(home.activity.filter((a) => a.lessons + a.drills + a.games + a.reviews > 0).map((a) => a.day));
    return {
      first: isFirstVisit(home.rows, home.cards),
      starter: starterOpening(rep.openings),
      cont: continueLesson(rep.openings, home.rows),
      streak: computeStreak(active, dayKey(new Date())),
    };
  }, [rep, home]);

  if (!view)
    return (
      <div className="mx-auto max-w-4xl p-4 desk:p-8" aria-busy="true">
        <Skeleton className="mb-4 h-48 rounded-xl" />
        <Skeleton className="h-32 rounded-xl" />
      </div>
    );

  const due = queue ? queueSize(queue) : 0;
  const weakCount = weak?.length ?? 0;

  return (
    <div className="mx-auto max-w-4xl p-4 desk:p-8" data-testid="home">
      {view.first ? (
        <section aria-label="Start here" data-testid="start-here" className="mb-6 rounded-2xl bg-panel p-6 shadow-card desk:p-8">
          <p className="mb-1 text-sm font-bold uppercase tracking-wide text-accent">New here?</p>
          <h1 className="mb-2 text-3xl font-black">Learn a chess opening you can actually play</h1>
          <p className="mb-6 max-w-2xl text-muted">
            Pick an opening, learn why each move is played, then play it yourself until it sticks. Everything you do is saved on this device.
          </p>
          <ol className="mb-6 grid gap-3 sm:grid-cols-3">
            {STEPS.map((s, i) => (
              <li key={s.title} className="rounded-xl bg-panel-2 p-4">
                <div className="mb-2 flex items-center gap-2 font-bold">
                  <span className="flex h-6 w-6 items-center justify-center rounded-full bg-accent text-sm text-accent-ink">{i + 1}</span>
                  <s.icon size={18} className="text-accent" aria-hidden="true" />
                  {s.title}
                </div>
                <p className="text-sm text-muted">{s.text}</p>
              </li>
            ))}
          </ol>
          {view.starter && (
            <div className="flex flex-wrap items-center gap-3">
              <Link
                to={`/learn/${view.starter.id}`}
                data-testid="start-first-lesson"
                className="inline-flex h-14 items-center gap-2 rounded-[10px] bg-accent px-8 text-lg font-extrabold text-accent-ink shadow-[0_4px_0_#4e7837] hover:bg-accent-hover"
              >
                <Play size={20} aria-hidden="true" /> Start with the {view.starter.name}
              </Link>
              <Link to="/learn" className="text-sm font-semibold text-accent hover:underline">
                or choose another opening
              </Link>
            </div>
          )}
        </section>
      ) : (
        <>
          <div className="mb-5 flex flex-wrap items-center gap-3">
            <h1 className="text-3xl font-black">Welcome back</h1>
            <span className="flex items-center gap-1.5 rounded-full bg-panel px-3 py-1 text-sm font-semibold" data-testid="home-streak">
              <Flame size={16} className="text-warn" aria-hidden="true" /> {view.streak.current} day streak
            </span>
          </div>
          <section aria-label="Today" className="mb-6 grid gap-3 sm:grid-cols-2" data-testid="today">
            {view.cont && (
              <Tile
                to={`/learn/${view.cont.opening.id}`}
                icon={<GraduationCap size={20} />}
                title={`Continue: ${view.cont.opening.name}`}
                text={`${view.cont.seen} of ${view.cont.total} lines seen`}
                testId="continue-lesson"
              />
            )}
            <Tile
              to="/drill?start=due"
              icon={<RotateCcw size={20} />}
              title={due > 0 ? `Review ${due} line${due === 1 ? '' : 's'} due today` : 'Nothing due today'}
              text={due > 0 ? 'Lines that are about to be forgotten.' : 'Learn a new line or practice any opening.'}
              testId="review-due"
            />
            {weakCount > 0 && (
              <Tile
                to="/drill?start=weak"
                icon={<TriangleAlert size={20} />}
                title={`Practice ${weakCount} weak spot${weakCount === 1 ? '' : 's'}`}
                text="The lines you get wrong most."
                testId="review-weak"
              />
            )}
          </section>
        </>
      )}

      <h2 className="mb-3 text-lg font-bold">Everything else</h2>
      <div className="grid gap-3 sm:grid-cols-2">
        <Tile to="/learn" icon={<GraduationCap size={20} />} title="Learn an opening" text="Step through the moves and the ideas behind them." />
        <Tile to="/drill" icon={<Layers size={20} />} title="Drill" text="Play lines from memory, positions or traps." />
        <Tile to="/play" icon={<Swords size={20} />} title="Play a game" text="Try your opening against a bot." />
        <Tile to="/openings" icon={<BookOpen size={20} />} title="Browse openings" text="The library, with a name explorer." />
      </div>
    </div>
  );
}
