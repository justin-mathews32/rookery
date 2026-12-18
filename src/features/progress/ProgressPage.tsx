import { Award, CalendarCheck, ChartNoAxesCombined, Flame, Gamepad2, Target } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { EmptyState } from '@/components/ui/EmptyState';
import { MasteryRing } from '@/components/ui/MasteryRing';
import { Skeleton } from '@/components/ui/Skeleton';
import { useRepertoire } from '@/data/useRepertoire';
import { db, type ActivityRow, type DrillSessionRow, type MistakeRow } from '@/db/db';
import { getGames } from '@/db/gamesRepo';
import { getAllCards, getDrillSessions, getMistakes } from '@/db/srsRepo';
import { BOT_LEVELS } from '@/engine/bots';
import { allLines, dueQueue, masteryByOpening, queueSize } from '@/lib/drill/queue';
import { formatLine, openingStats, type LineStatus } from '@/lib/drill/lineStats';
import { getAllLessonProgress } from '@/db/progressRepo';
import { getSavedPositions } from '@/db/savedPositionsRepo';
import type { SavedPosition } from '@/lib/explore/saved';
import type { SavedGame } from '@/lib/play/game';
import { computeStreak, dayKey, mistakesByOpening, recentDays, recordByLevel } from '@/lib/progress';
import { isMastered, type SrsCard } from '@/lib/srs/scheduler';

interface Loaded {
  activity: ActivityRow[];
  games: SavedGame[];
  mistakes: MistakeRow[];
  cards: SrsCard[];
  sessions: DrillSessionRow[];
  learned: Map<string, Set<string>>;
  saved: SavedPosition[];
}

function useProgressData(): Loaded | null {
  const [data, setData] = useState<Loaded | null>(null);
  useEffect(() => {
    let alive = true;
    Promise.all([
      db.activity.toArray().catch(() => [] as ActivityRow[]),
      getGames(500),
      getMistakes(),
      getAllCards(),
      getDrillSessions(8),
      getAllLessonProgress(),
      getSavedPositions(),
    ]).then(([activity, games, mistakes, cards, sessions, learned, saved]) => {
      if (alive) setData({ activity, games, mistakes, cards, sessions, learned, saved });
    });
    return () => {
      alive = false;
    };
  }, []);
  return data;
}

const STATUS_LABEL: Record<LineStatus, string> = { new: 'new', seen: 'seen', learning: 'learning', known: 'known', mastered: 'mastered' };
const STATUS_STYLE: Record<LineStatus, string> = {
  new: 'bg-ink/10 text-muted',
  seen: 'bg-info/20 text-info',
  learning: 'bg-warn/20 text-warn',
  known: 'bg-accent/20 text-accent',
  mastered: 'bg-accent text-accent-ink',
};

function Stat({ icon, value, label, testId, hint }: { icon: React.ReactNode; value: string; label: string; testId: string; hint?: string }) {
  return (
    <div className="rounded-card bg-panel p-4 shadow-card" data-testid={testId}>
      <div className="mb-2 flex items-center gap-2 text-sm text-muted">
        <span className="text-accent">{icon}</span>
        {label}
      </div>
      <div className="text-3xl font-extrabold tabular-nums">{value}</div>
      {hint && <div className="mt-1 text-xs text-muted">{hint}</div>}
    </div>
  );
}

function Panel({ title, children, testId, hint }: { title: string; children: React.ReactNode; testId?: string; hint?: string }) {
  return (
    <section className="rounded-card bg-panel p-5 shadow-card" data-testid={testId} aria-label={title}>
      <h2 className="font-bold">{title}</h2>
      {hint && <p className="mb-3 text-sm text-muted">{hint}</p>}
      <div className={hint ? '' : 'mt-3'}>{children}</div>
    </section>
  );
}

export function ProgressPage() {
  const { data: rep } = useRepertoire();
  const d = useProgressData();
  const [now] = useState(() => Date.now());

  const view = useMemo(() => {
    if (!d || !rep) return null;
    const today = dayKey(new Date(now));
    const active = new Set(d.activity.filter((a) => a.lessons + a.drills + a.games + a.reviews > 0).map((a) => a.day));
    const streak = computeStreak(active, today);
    const queue = dueQueue(rep.openings, d.cards, d.learned, now, d.saved);
    const mastery = masteryByOpening(rep.openings, d.cards);
    const totalLines = rep.openings.reduce((n, o) => n + allLines(o).length, 0);
    const lineCards = d.cards.filter((c) => c.kind === 'line');
    const mastered = lineCards.filter(isMastered).length;
    const records = recordByLevel(d.games).sort((a, b) => BOT_LEVELS.findIndex((l) => l.id === a.level) - BOT_LEVELS.findIndex((l) => l.id === b.level));
    const stats = openingStats(rep.openings, d.cards, d.learned);
    return {
      stats,
      streak,
      days: recentDays(active, today, 28),
      due: queueSize(queue),
      mastery,
      totalLines,
      mastered,
      started: lineCards.length,
      records,
      mistakes: mistakesByOpening(d.mistakes).slice(0, 6),
      gamesPlayed: d.games.filter((g) => g.botLevel !== 'imported').length,
    };
  }, [d, rep, now]);

  if (!view || !rep)
    return (
      <div className="mx-auto grid max-w-5xl gap-4 p-4 desk:p-8 sm:grid-cols-2" aria-busy="true">
        {Array.from({ length: 4 }, (_, i) => (
          <Skeleton key={i} className="h-32 rounded-card" />
        ))}
      </div>
    );

  const nameOf = (id: string) => rep.openings.find((o) => o.id === id)?.name ?? id;
  const noActivity = view.streak.longest === 0 && view.gamesPlayed === 0 && view.started === 0;

  return (
    <div className="mx-auto max-w-5xl p-4 desk:p-8">
      <div className="mb-6 flex items-center gap-3">
        <ChartNoAxesCombined size={26} className="text-accent" />
        <div>
          <h1 className="text-2xl font-extrabold">Progress</h1>
          <p className="text-sm text-muted">Everything is saved on this device only.</p>
        </div>
      </div>

      <div className="mb-4 grid grid-cols-2 gap-3 md:grid-cols-4">
        <Stat
          icon={<Flame size={18} />}
          value={`${view.streak.current}`}
          label="Day streak"
          testId="stat-streak"
          hint={view.streak.activeToday ? 'You practiced today' : view.streak.current > 0 ? 'Practice today to keep it' : `Longest: ${view.streak.longest}`}
        />
        <Stat icon={<CalendarCheck size={18} />} value={`${view.due}`} label="Drills due" testId="stat-due" hint={view.due ? 'Ready in Drill' : 'All caught up'} />
        <Stat icon={<Award size={18} />} value={`${view.mastered}`} label="Lines mastered" testId="stat-mastered" hint={`of ${view.totalLines} · ${view.started} started`} />
        <Stat icon={<Gamepad2 size={18} />} value={`${view.gamesPlayed}`} label="Games played" testId="stat-games" />
      </div>

      {noActivity && (
        <div className="mb-4 rounded-card bg-panel shadow-card">
          <EmptyState icon={Target} title="Nothing to show yet">
            Learn a line, drill it, or play a game and your progress will appear here.
            <div className="mt-3 flex justify-center gap-4">
              <Link to="/learn" className="text-accent underline">Start learning</Link>
              <Link to="/play" className="text-accent underline">Play a game</Link>
            </div>
          </EmptyState>
        </div>
      )}

      <div className="grid gap-4 md:grid-cols-2">
        <Panel title="Last 4 weeks" hint="Days you learned, drilled, played or reviewed." testId="panel-activity">
          <div className="grid grid-cols-7 gap-1.5" role="img" aria-label={`${view.days.filter((x) => x.active).length} active days in the last 28`}>
            {view.days.map((x) => (
              <div
                key={x.day}
                title={`${x.day}${x.active ? ' · practiced' : ''}`}
                className={`aspect-square rounded-chip ${x.active ? 'bg-accent' : 'bg-raise'}`}
              />
            ))}
          </div>
        </Panel>

        <Panel title="Record against each bot" hint="Wins, draws and losses at every level you have played." testId="panel-record">
          {view.records.length === 0 ? (
            <p className="text-sm text-muted">No games yet. <Link to="/play" className="text-accent underline">Play one</Link>.</p>
          ) : (
            <ul className="flex flex-col gap-2">
              {view.records.map((r) => {
                const lvl = BOT_LEVELS.find((l) => l.id === r.level);
                return (
                  <li key={r.level} className="text-sm">
                    <div className="mb-1 flex justify-between">
                      <span className="font-semibold">{lvl?.name ?? r.level} <span className="font-normal text-muted">≈ {lvl && lvl.approxElo < 3000 ? lvl.approxElo : 'max'}</span></span>
                      <span className="tabular-nums text-muted" data-testid={`record-${r.level}`}>
                        {r.wins}W {r.draws}D {r.losses}L
                      </span>
                    </div>
                    <div className="flex h-2 overflow-hidden rounded-full bg-raise" aria-hidden="true">
                      <div className="bg-accent" style={{ width: `${(r.wins / r.games) * 100}%` }} />
                      <div className="bg-muted" style={{ width: `${(r.draws / r.games) * 100}%` }} />
                      <div className="bg-danger" style={{ width: `${(r.losses / r.games) * 100}%` }} />
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </Panel>

        <Panel title="Where you make mistakes" hint="Openings with the most wrong moves in drills." testId="panel-mistakes">
          {view.mistakes.length === 0 ? (
            <p className="text-sm text-muted">No drill mistakes recorded yet.</p>
          ) : (
            <ul className="flex flex-col gap-2">
              {view.mistakes.map((m) => (
                <li key={m.openingId} className="rounded-control bg-panel-2 p-3 text-sm">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold">{nameOf(m.openingId)}</span>
                    <span className="shrink-0 rounded-full bg-danger/20 px-2 py-0.5 text-xs font-bold text-danger-text">{m.count}</span>
                  </div>
                  <p className="mt-0.5 text-xs text-muted">
                    Most missed: move {Math.ceil(m.worstPly / 2)} — you played <span className="font-mono">{m.worstWrong || '—'}</span>, the book move is <span className="font-mono">{m.worstCorrect}</span> ({m.worstCount}×).
                  </p>
                  <Link to={`/drill?opening=${m.openingId}`} className="mt-1 inline-block text-xs font-semibold text-accent hover:underline">
                    Drill this opening
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Panel>

        <Panel title="Recent drill sessions" testId="panel-sessions">
          {!d || d.sessions.length === 0 ? (
            <p className="text-sm text-muted">No sessions yet.</p>
          ) : (
            <ul className="divide-y divide-line text-sm">
              {d.sessions.map((s) => (
                <li key={s.id} className="flex items-center gap-3 py-2">
                  <span className="min-w-0 flex-1 truncate">{s.title}</span>
                  <span className="tabular-nums text-muted">{Math.round(s.accuracy * 100)}%</span>
                  <span className="w-16 text-right text-xs text-muted">{new Date(s.finishedAt).toLocaleDateString()}</span>
                </li>
              ))}
            </ul>
          )}
        </Panel>
      </div>

      <div className="mt-4">
        <Panel
          title="Your lines"
          hint="Every line you have practiced, with how often you played its moves right the first time."
          testId="panel-lines"
        >
          {view.stats.every((s) => s.practiced === 0) ? (
            <p className="text-sm text-muted">
              No lines practiced yet. Open a lesson and press <b>Practice</b>, or start a <Link to="/drill" className="text-accent underline">drill</Link>.
            </p>
          ) : (
            <ul className="flex flex-col gap-2">
              {view.stats
                .filter((s) => s.practiced > 0)
                .map((s) => (
                  <li key={s.opening.id}>
                    <details className="group rounded-control bg-panel-2" data-testid={`lines-${s.opening.id}`}>
                      <summary className="flex cursor-pointer list-none items-center gap-3 px-3 py-2.5 text-sm">
                        <MasteryRing value={view.mastery.get(s.opening.id) ?? 0} size={30} label={`${s.opening.name} line progress`} />
                        <span className="min-w-0 flex-1">
                          <span className="block truncate font-semibold">{s.opening.name}</span>
                          <span className="block text-xs text-muted">
                            {s.practiced} of {s.lines.length} lines practiced · {s.mastered} mastered
                          </span>
                        </span>
                        <span className="shrink-0 text-right">
                          <span className="block text-lg font-extrabold tabular-nums">{s.accuracy === null ? '–' : `${Math.round(s.accuracy * 100)}%`}</span>
                          <span className="block text-xs uppercase tracking-wide text-muted">accuracy</span>
                        </span>
                      </summary>
                      <ul className="divide-y divide-line/60 border-t border-line/60 px-3 pb-1">
                        {s.lines.map((l) => (
                          <li key={l.line.id} className="flex items-center gap-2 py-2 text-xs" data-status={l.status}>
                            <span className="min-w-0 flex-1 truncate font-mono text-ink/90">{formatLine(l.line.path)}</span>
                            {l.weak && <span className="rounded bg-danger/20 px-1.5 py-0.5 font-bold uppercase text-danger-text">weak</span>}
                            <span className={`rounded px-1.5 py-0.5 font-bold uppercase ${STATUS_STYLE[l.status]}`}>{STATUS_LABEL[l.status]}</span>
                            <span className="w-24 shrink-0 text-right tabular-nums text-muted">
                              {l.accuracy === null ? '' : `${Math.round(l.accuracy * 100)}% · `}
                              {l.attempts > 0 ? `${l.attempts} run${l.attempts === 1 ? '' : 's'}` : ''}
                            </span>
                          </li>
                        ))}
                      </ul>
                    </details>
                  </li>
                ))}
            </ul>
          )}
        </Panel>
      </div>

      <div className="mt-4">
        <Panel title="Mastery by opening" hint="A line counts as mastered when you can recall it after three weeks. The ring fills as every line in the opening gets there." testId="panel-mastery">
          {(['white', 'black'] as const).map((side) => (
            <div key={side} className="mb-4 last:mb-0">
              <h3 className="mb-2 text-xs font-bold uppercase tracking-wide text-muted">As {side === 'white' ? 'White' : 'Black'}</h3>
              <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
                {rep.openings
                  .filter((o) => o.side === side)
                  .map((o) => (
                    <li key={o.id}>
                      <Link to={`/openings/${o.id}`} className="flex items-center gap-3 rounded-control bg-panel-2 px-3 py-2 hover:bg-raise">
                        <MasteryRing value={view.mastery.get(o.id) ?? 0} size={34} label={`${o.name} mastery`} />
                        <span className="min-w-0 truncate text-sm">{o.name}</span>
                      </Link>
                    </li>
                  ))}
              </ul>
            </div>
          ))}
        </Panel>
      </div>
    </div>
  );
}
