import { Bookmark, CalendarCheck, Dices, Layers, Swords, Target, TriangleAlert, Zap } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { Segmented } from '@/components/ui/Segmented';
import { Skeleton } from '@/components/ui/Skeleton';
import { useRepertoire } from '@/data/useRepertoire';
import { saveDrillSession } from '@/db/srsRepo';
import { queueSize } from '@/lib/drill/queue';
import { seededRng } from '@/lib/repertoire/tree';
import { DrillSession, type SessionOutcome } from './DrillSession';
import { DrillSummary, summarize } from './DrillSummary';
import { buildItems, type Built, type DrillConfig } from './items';
import { useDueQueue } from './useDueQueue';
import { getSavedPositions } from '@/db/savedPositionsRepo';
import type { SavedPosition } from '@/lib/explore/saved';
import { useWeakLines } from './useWeakLines';

function Card({ icon, title, hint, children, testId }: { icon: React.ReactNode; title: string; hint: string; children: React.ReactNode; testId?: string }) {
  return (
    <section className="flex flex-col gap-3 rounded-card bg-panel p-5 shadow-card" data-testid={testId}>
      <div className="flex items-start gap-3">
        <div className="rounded-control bg-raise p-2 text-accent">{icon}</div>
        <div>
          <h2 className="font-bold">{title}</h2>
          <p className="text-sm text-muted">{hint}</p>
        </div>
      </div>
      {children}
    </section>
  );
}

export function DrillPage() {
  const { data, error } = useRepertoire();
  const { queue, refresh } = useDueQueue();
  const [params] = useSearchParams();
  const [phase, setPhase] = useState<'setup' | 'run' | 'summary'>('setup');
  const [built, setBuilt] = useState<Built | null>(null);
  const [cfg, setCfg] = useState<DrillConfig | null>(null);
  const [outcome, setOutcome] = useState<SessionOutcome | null>(null);
  const [runKey, setRunKey] = useState(0);
  const weak = useWeakLines(runKey + (phase === 'setup' ? 1 : 0));
  const [savedAll, setSavedAll] = useState<SavedPosition[] | null>(null);
  useEffect(() => {
    if (phase !== 'setup') return;
    let alive = true;
    getSavedPositions().then((p) => alive && setSavedAll(p));
    return () => {
      alive = false;
    };
  }, [phase, runKey]);

  const [openingId, setOpeningId] = useState(params.get('opening') ?? '');
  const [count, setCount] = useState(5);
  const [posSide, setPosSide] = useState<'any' | 'white' | 'black'>('any');
  const [trapId, setTrapId] = useState('');

  // Links from the home screen (?start=due or ?start=weak) begin the session straight away.
  const autoStart = useRef(params.get('start'));
  useEffect(() => {
    const want = autoStart.current;
    if (!want || !data || phase !== 'setup') return;
    const ready = want === 'due' ? queue !== null : want === 'weak' ? weak !== null : false;
    if (!ready) return;
    autoStart.current = null;
    const c: DrillConfig = want === 'weak' ? { type: 'weak' } : { type: 'due' };
    const b = buildItems(c, data, queue, seededRng(Date.now() & 0xffffffff), weak?.map((w) => w.line));
    if (b.items.length === 0) return;
    setRunKey((k) => k + 1);
    setCfg(c);
    setBuilt(b);
    setOutcome(null);
    setPhase('run');
  }, [data, queue, weak, phase]);

  const grouped = useMemo(() => {
    if (!data) return [];
    return [
      { label: 'As White', list: data.openings.filter((o) => o.side === 'white') },
      { label: 'As Black', list: data.openings.filter((o) => o.side === 'black') },
    ];
  }, [data]);

  if (error) return <p role="alert" className="p-8 text-danger-text">Could not load the repertoire: {error}</p>;
  if (!data)
    return (
      <div className="mx-auto grid max-w-5xl gap-4 p-8 sm:grid-cols-2" aria-busy="true">
        {Array.from({ length: 4 }, (_, i) => (
          <Skeleton key={i} className="h-40 rounded-card" />
        ))}
      </div>
    );

  const start = (c: DrillConfig) => {
    const b = buildItems(c, data, queue, seededRng(Date.now() & 0xffffffff), weak?.map((w) => w.line), savedAll ?? []);
    if (b.items.length === 0) return;
    setRunKey((k) => k + 1);
    setCfg(c);
    setBuilt(b);
    setOutcome(null);
    setPhase('run');
  };

  if (phase === 'run' && built && cfg)
    return (
      <DrillSession
        key={runKey}
        title={built.title}
        type={cfg.type}
        items={built.items}
        onExit={() => {
          setPhase('setup');
          refresh();
        }}
        onFinish={(o) => {
          const sum = summarize(o);
          void saveDrillSession({
            startedAt: o.startedAt,
            finishedAt: Date.now(),
            type: o.type,
            title: o.title,
            items: o.results.length,
            accuracy: sum.accuracy,
            linesMastered: sum.mastered,
            seconds: sum.seconds,
          });
          setOutcome(o);
          setPhase('summary');
          refresh();
        }}
      />
    );

  if (phase === 'summary' && outcome)
    return <DrillSummary outcome={outcome} onAgain={() => cfg && start(cfg)} onBack={() => setPhase('setup')} />;

  const due = queue?.due.length ?? 0;
  const fresh = queue?.fresh.length ?? 0;
  const total = queue ? queueSize(queue) : 0;

  return (
    <div className="mx-auto max-w-5xl p-4 desk:p-8">
      <div className="mb-6 flex items-center gap-3">
        <Target size={26} className="text-accent" />
        <div>
          <h1 className="text-2xl font-extrabold">Drill</h1>
          <p className="text-sm text-muted">Play your side from memory. The opponent answers with replies real players choose, so you meet different branches.</p>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <Card icon={<CalendarCheck size={20} />} title="Due today" hint="Lines scheduled for review, plus lines you learned but have not drilled yet." testId="card-due">
          <div className="text-3xl font-extrabold tabular-nums" data-testid="due-count">
            {queue ? total : '…'}
          </div>
          <p className="text-sm text-muted">
            {queue ? `${due} due · ${fresh} new from Learn` : 'Checking your schedule…'}
          </p>
          {queue && total === 0 && (
            <p className="text-sm text-muted">Nothing is due. Learn a line first, or pick any drill below.</p>
          )}
          <Button variant="primary" disabled={total === 0} onClick={() => start({ type: 'due' })}>
            Start due drill
          </Button>
        </Card>

        <Card
          icon={<TriangleAlert size={20} />}
          title="Weak spots"
          hint="The lines you get wrong most: recent wrong moves and lines that slipped in review."
          testId="card-weak"
        >
          <div className="text-3xl font-extrabold tabular-nums" data-testid="weak-count">
            {weak ? weak.length : '…'}
          </div>
          {weak && weak.length > 0 ? (
            <ul className="space-y-0.5 text-sm text-muted" data-testid="weak-list">
              {weak.slice(0, 3).map((w) => (
                <li key={w.line.id} className="truncate">
                  <span className="font-semibold text-ink/90">{data.openings.find((o) => o.id === w.line.openingId)?.name}</span>
                  {' · '}
                  {w.failures > 0 ? `wrong in ${w.failures} of ${w.attempts} run${w.attempts === 1 ? '' : 's'}` : `${w.lapses} slip${w.lapses === 1 ? '' : 's'} in review`}
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-muted">{weak ? 'Nothing yet. Lines you miss in a drill will show up here.' : 'Checking your history…'}</p>
          )}
          <Button variant="primary" disabled={!weak || weak.length === 0} onClick={() => start({ type: 'weak' })}>
            Practice weak spots
          </Button>
        </Card>

        <Card
          icon={<Bookmark size={20} />}
          title="Saved positions"
          hint="Positions you saved in Explore. Find a move Stockfish approves of."
          testId="card-saved"
        >
          <div className="text-3xl font-extrabold tabular-nums" data-testid="saved-count">
            {savedAll ? savedAll.length : '…'}
          </div>
          <p className="text-sm text-muted" data-testid="saved-due">
            {savedAll ? `${queue?.saved.length ?? 0} due for review` : 'Loading…'}
          </p>
          {savedAll && savedAll.length === 0 && (
            <p className="text-sm text-muted">
              Nothing saved yet. In <Link to="/explore" className="text-accent underline">Explore</Link>, press “Add to review” on a position.
            </p>
          )}
          <Button variant="primary" disabled={!savedAll || savedAll.length === 0} onClick={() => start({ type: 'saved' })}>
            Practice saved positions
          </Button>
        </Card>

        <Card icon={<Layers size={20} />} title="One opening" hint="Random lines of a single opening." testId="card-opening">
          <label className="text-sm">
            <span className="sr-only">Opening</span>
            <select
              value={openingId}
              onChange={(e) => setOpeningId(e.target.value)}
              className="w-full rounded-control border border-line bg-panel-2 px-3 py-2.5 text-sm"
              aria-label="Opening to drill"
            >
              <option value="">Choose an opening…</option>
              {grouped.map((g) => (
                <optgroup key={g.label} label={g.label}>
                  {g.list.map((o) => (
                    <option key={o.id} value={o.id}>
                      {o.name}
                    </option>
                  ))}
                </optgroup>
              ))}
            </select>
          </label>
          <div className="flex items-center gap-3">
            <Segmented label="Lines per session" value={count} onChange={setCount} options={[{ value: 3, label: '3' }, { value: 5, label: '5' }, { value: 10, label: '10' }]} />
            <span className="text-xs text-muted">lines</span>
          </div>
          <Button variant="primary" disabled={!openingId} onClick={() => start({ type: 'opening', openingId, count })}>
            Start
          </Button>
        </Card>

        <Card icon={<Swords size={20} />} title="My whole repertoire" hint="Random openings from one side." testId="card-repertoire">
          <div className="flex gap-2">
            <Button onClick={() => start({ type: 'repertoire', side: 'white', count })}>As White</Button>
            <Button onClick={() => start({ type: 'repertoire', side: 'black', count })}>As Black</Button>
          </div>
          <p className="text-xs text-muted">{count} lines per session (change it in “One opening”).</p>
        </Card>

        <Card icon={<Dices size={20} />} title="Random position" hint="A position from one of your lines. Find the book move." testId="card-positions">
          <Segmented label="Side" value={posSide} onChange={setPosSide} options={[{ value: 'any', label: 'Any' }, { value: 'white', label: 'White' }, { value: 'black', label: 'Black' }]} />
          <Button onClick={() => start({ type: 'positions', side: posSide === 'any' ? undefined : posSide, count: 10 })}>Start 10 positions</Button>
        </Card>

        <Card icon={<Zap size={20} />} title="Trap drills" hint="Play the trap yourself, move by move, until you can spring it from memory." testId="card-traps">
          <label className="text-sm">
            <span className="sr-only">Trap</span>
            <select
              value={trapId}
              onChange={(e) => setTrapId(e.target.value)}
              className="w-full rounded-control border border-line bg-panel-2 px-3 py-2.5 text-sm"
              aria-label="Trap to drill"
            >
              <option value="">All traps</option>
              {data.traps.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name}
                </option>
              ))}
            </select>
          </label>
          <Button onClick={() => start({ type: 'traps', trapId: trapId || undefined })}>Start trap drill</Button>
        </Card>
      </div>

      {data.openings.length === 0 && <EmptyState icon={Target} title="No openings" />}
    </div>
  );
}
