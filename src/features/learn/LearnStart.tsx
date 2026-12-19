import { ArrowRight, Flame, GraduationCap, Play, RotateCcw, Target } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Skeleton } from '@/components/ui/Skeleton';
import { useRepertoire } from '@/data/useRepertoire';
import { db, type ActivityRow } from '@/db/db';
import { getAllCards } from '@/db/srsRepo';
import { getAllLessonProgress } from '@/db/progressRepo';
import { continueLesson, isFirstVisit, starterOpening, type LessonRow } from '@/lib/home';
import { computeStreak, dayKey } from '@/lib/progress';
import type { SrsCard } from '@/lib/srs/scheduler';

function useHomeData() {
  const [state, setState] = useState<{ rows: LessonRow[]; cards: SrsCard[]; activity: ActivityRow[] } | null>(
    null,
  );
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
  {
    icon: GraduationCap,
    title: 'Learn',
    text: 'Step through a line. Every move says why it is played and what it does.',
  },
  {
    icon: Target,
    title: 'Practice',
    text: 'Play the moves yourself. Wrong moves are explained and you try again.',
  },
  {
    icon: RotateCcw,
    title: 'Review',
    text: 'The site brings back the lines you miss, right when you are about to forget them.',
  },
];

function Tile({
  to,
  icon,
  title,
  text,
  testId,
}: {
  to: string;
  icon: React.ReactNode;
  title: string;
  text: string;
  testId?: string;
}) {
  return (
    <Link
      to={to}
      data-testid={testId}
      className="group flex items-start gap-3 rounded-card bg-panel p-4 shadow-card transition hover:bg-panel-2"
    >
      <span className="rounded-control bg-raise p-2 text-accent">{icon}</span>
      <span className="min-w-0 flex-1">
        <span className="block font-bold">{title}</span>
        <span className="block text-sm text-muted">{text}</span>
      </span>
      <ArrowRight
        size={18}
        className="mt-1 text-muted transition group-hover:translate-x-0.5 group-hover:text-ink"
        aria-hidden="true"
      />
    </Link>
  );
}

/** The top of Learn: where to start for a newcomer, and where to pick up for someone who is back. */
export function LearnStart() {
  const { data: rep } = useRepertoire();
  const home = useHomeData();

  const view = useMemo(() => {
    if (!rep || !home) return null;
    const active = new Set(
      home.activity.filter((a) => a.lessons + a.drills + a.games + a.reviews > 0).map((a) => a.day),
    );
    return {
      first: isFirstVisit(home.rows, home.cards),
      starter: starterOpening(rep.openings),
      cont: continueLesson(rep.openings, home.rows),
      streak: computeStreak(active, dayKey(new Date())),
    };
  }, [rep, home]);

  if (!view)
    return (
      <div className="mb-6" aria-busy="true">
        <Skeleton className="h-40 rounded-card" />
      </div>
    );

  return (
    <div className="mb-8" data-testid="home">
      {view.first ? (
        <section
          aria-label="Start here"
          data-testid="start-here"
          className="rounded-card bg-panel p-6 shadow-card desk:p-8"
        >
          <p className="mb-1 text-sm font-bold uppercase tracking-wide text-accent">New here?</p>
          <h1 className="mb-2 text-3xl font-black">Learn a chess opening you can actually play</h1>
          <p className="mb-6 max-w-2xl text-muted">
            Pick an opening, learn why each move is played, then play it yourself until it sticks. Everything
            you do is saved on this device.
          </p>
          <ol className="mb-6 grid gap-3 sm:grid-cols-3">
            {STEPS.map((s, i) => (
              <li key={s.title} className="rounded-card bg-panel-2 p-4">
                <div className="mb-2 flex items-center gap-2 font-bold">
                  <span className="flex h-6 w-6 items-center justify-center rounded-full bg-accent text-sm text-accent-ink">
                    {i + 1}
                  </span>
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
                className="inline-flex h-14 items-center gap-2 rounded-[10px] bg-accent px-8 text-lg font-extrabold text-accent-ink shadow-btn hover:bg-accent-hover"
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
          <div className="mb-4 flex flex-wrap items-center gap-3">
            <h2 className="text-2xl font-black">Welcome back</h2>
            <span
              className="flex items-center gap-1.5 rounded-full bg-panel px-3 py-1 text-sm font-semibold"
              data-testid="home-streak"
            >
              <Flame size={16} className="text-warn" aria-hidden="true" /> {view.streak.current} day streak
            </span>
          </div>
          <section aria-label="Today" className="grid gap-3 sm:grid-cols-2" data-testid="today">
            {view.cont && (
              <Tile
                to={`/learn/${view.cont.opening.id}`}
                icon={<GraduationCap size={20} />}
                title={`Continue: ${view.cont.opening.name}`}
                text={`${view.cont.seen} of ${view.cont.total} lines seen`}
                testId="continue-lesson"
              />
            )}
          </section>
        </>
      )}
    </div>
  );
}
