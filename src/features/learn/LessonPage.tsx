import type { DrawShape } from '@lichess-org/chessground/draw';
import { ArrowLeft, CheckCircle2, Lightbulb, SearchX, Target, XCircle, Zap } from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useStore } from 'zustand';
import { BoardColumn } from '@/components/board/BoardColumn';
import { ControlsBar } from '@/components/board/ControlsBar';
import { MoveText } from '@/components/board/MoveText';
import { Chip } from '@/components/ui/Chip';
import { EngineLines } from '@/components/board/EngineLines';
import { useBoardKeys } from '@/components/board/useBoardKeys';
import { AnalysisTab, PanelTabs } from '@/components/analysis/AnalysisTab';
import { Workspace } from '@/components/layout/Workspace';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { Skeleton } from '@/components/ui/Skeleton';
import { VideoList } from '@/components/video/VideoList';
import { Toggle } from '@/components/ui/Toggle';
import { getOpening, getTrap } from '@/data/library';
import type { Opening, Trap, TreeNode } from '@/data/types';
import { useFrequencies } from '@/data/useFrequencies';
import { useRepertoire } from '@/data/useRepertoire';
import { moveKinds } from '@/lib/chess/describeMove';
import type { GuideRow } from '@/lib/repertoire/guide';
import { whoMoved } from '@/lib/repertoire/parse';
import { useAnalysis } from '@/engine/useAnalysis';
import {
  branchPointIndexes,
  commonPrefix,
  leafKey,
  lessonProgress,
  nextStep,
  nextUnvisitedLeaf,
  practiceLine,
} from '@/lib/repertoire/lesson';
import { nodeAtPath } from '@/lib/repertoire/tree';
import { createGameStore, fenAtPly, viewedFen } from '@/stores/gameStore';
import { useSettings } from '@/stores/settingsStore';
import { saveDrillSession } from '@/db/srsRepo';
import { lineId } from '@/lib/drill/queue';
import { DrillSession, type SessionOutcome } from '@/features/drill/DrillSession';
import { summarize } from '@/features/drill/DrillSummary';
import type { DrillItem } from '@/features/drill/items';
import { Breadcrumb } from './Breadcrumb';
import { MoveGuide, previewBrush } from './MoveGuide';
import { SummaryCard } from './SummaryCard';
import { TheirOptions, YourMove } from './TheirOptions';
import { TrapPlayer } from './TrapPlayer';
import { recordActivity, useLessonProgress } from './useLessonProgress';

function followMain(root: TreeNode, from: string[]): string[] {
  const out = [...from];
  let n = nodeAtPath(root, from);
  while (n && n.children[0]) {
    out.push(n.children[0].san);
    n = n.children[0];
  }
  return out;
}

function Lesson({ o, traps }: { o: Opening; traps: Trap[] }) {
  const settings = useSettings();
  const [path, setPath] = useState<string[]>([]);
  const [showTrap, setShowTrap] = useState<Trap | null>(null);
  const { visited, markVisited } = useLessonProgress(o.id);
  const freq = useFrequencies();
  const navigate = useNavigate();
  const [hover, setHover] = useState<GuideRow | null>(null);
  // A move previewed from the Analysis tab (the same green arrow as the other tabs use for a hint).
  const [analysisHover, setAnalysisHover] = useState<string | null>(null);
  // Active practice: play this line from memory (the Drill engine, with the same scoring and schedule).
  const [practice, setPractice] = useState<{ item: DrillItem; path: string[] } | null>(null);
  const [practiced, setPracticed] = useState<{ grade: number; mistakes: number; hints: number } | null>(null);

  const store = useMemo(() => {
    const s = createGameStore();
    s.setState({ orientation: o.side });
    return s;
  }, [o.id, o.side]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    store.getState().loadSan(path);
  }, [store, path]);

  const node = nodeAtPath(o.tree, path) ?? o.tree;
  const step = nextStep(node, o.side);
  const atEnd = path.length > 0 && !step;
  const startFen = useStore(store, (s) => s.startFen);
  const moves = useStore(store, (s) => s.moves);
  const ply = useStore(store, (s) => s.ply);
  const fen = viewedFen({ startFen, moves, ply });

  // Mark a line as seen when the learner reaches its end.
  useEffect(() => {
    if (atEnd) {
      void markVisited(leafKey(path));
      void recordActivity('lessons');
    }
  }, [atEnd, path, markVisited]);

  const analysis = useAnalysis(fen, {
    enabled: settings.learnEngine,
    multiPv: 1,
    depth: settings.analysisDepth,
  });
  const best = analysis.lines[0];

  const go = useCallback((p: string[]) => setPath(p), []);
  useEffect(() => setHover(null), [path]); // eslint-disable-line react-hooks/set-state-in-effect
  const actions = useMemo(
    () => ({
      back: () => setPath((p) => p.slice(0, -1)),
      forward: () =>
        setPath((p) => {
          const n = nodeAtPath(o.tree, p);
          const next = n?.children.find((c) => !c.avoid) ?? n?.children[0];
          return next ? [...p, next.san] : p;
        }),
      start: () => setPath([]),
      end: () => setPath((p) => followMain(o.tree, p)),
      flip: () => store.getState().flip(),
    }),
    [o.tree, store],
  );
  useBoardKeys(actions);

  const progress = lessonProgress(o, visited);
  const nextLeaf = nextUnvisitedLeaf(o.tree, visited, path);
  const forks = branchPointIndexes(o.tree, path).filter((i) => i < path.length);
  const lastFork = forks.length ? forks[forks.length - 1]! : null;
  const trap = node.trap ? traps.find((t) => t.id === node.trap) : undefined;
  const startPractice = () => {
    const full = practiceLine(o.tree, path);
    setPracticed(null);
    setPractice({
      item: { kind: 'line', opening: o, forced: full, lineId: lineId(o.id, full), label: o.name },
      path: full,
    });
  };

  const shapes = useMemo(() => {
    const out: DrawShape[] = node.arrows.map((a) => ({
      orig: a.from as never,
      dest: a.to as never,
      brush: a.color,
    }));
    // Hovering a move in the list previews it on the board.
    if (hover)
      out.push({
        orig: hover.uci.slice(0, 2) as never,
        dest: hover.uci.slice(2, 4) as never,
        brush: previewBrush(hover.role),
      });
    if (analysisHover)
      out.push({
        orig: analysisHover.slice(0, 2) as never,
        dest: analysisHover.slice(2, 4) as never,
        brush: 'green',
      });
    return out;
  }, [node, hover, analysisHover]);
  const lastPlayed = ply > 0 ? moves[ply - 1] : undefined;
  const analysisLast = useMemo(
    () =>
      lastPlayed
        ? {
            fenBefore: fenAtPly(startFen, moves, ply - 1),
            san: lastPlayed.san,
            uci: lastPlayed.uci,
            color: lastPlayed.color,
          }
        : null,
    [lastPlayed, startFen, moves, ply],
  );
  const parentFen = (nodeAtPath(o.tree, path.slice(0, -1)) ?? o.tree).fen;
  const kinds = useMemo(
    () => (path.length ? moveKinds(parentFen, node.san) : []),
    [path.length, parentFen, node.san],
  );

  const panel = (
    <>
      <div className="border-b border-line px-4 py-3">
        <div className="flex items-start gap-2">
          <Link
            to="/learn"
            aria-label="Back to lessons"
            className="-ml-1 mt-0.5 rounded-chip p-1.5 text-muted hover:bg-raise hover:text-ink"
          >
            <ArrowLeft size={18} />
          </Link>
          <div className="min-w-0 flex-1">
            <h1 className="text-lg font-extrabold leading-snug">{o.name}</h1>
            <div className="text-sm text-muted" data-testid="lesson-progress">
              You play {o.side === 'white' ? 'White' : 'Black'} · {progress.seen} of {progress.total} lines
              seen
            </div>
          </div>
          <label className="mt-1 flex items-center gap-2 text-xs text-muted">
            Engine
            <Toggle
              label="Show engine in lesson"
              checked={settings.learnEngine}
              onChange={(v) => settings.set('learnEngine', v)}
            />
          </label>
        </div>
        <Button
          size="sm"
          variant="primary"
          className="mt-3 w-full"
          onClick={startPractice}
          data-testid="practice-line"
        >
          <Target size={14} /> Practice this line
        </Button>
      </div>

      <div className="thin-scroll min-h-0 flex-1 overflow-y-auto">
        {practiced && (
          <div
            role="status"
            data-testid="practice-result"
            className={`mx-4 mt-3 flex items-start gap-2 rounded-card p-3 text-sm ${practiced.grade >= 4 ? 'bg-accent/15 text-accent' : 'bg-warn/15 text-warn'}`}
          >
            {practiced.grade >= 4 ? (
              <CheckCircle2 size={18} className="mt-0.5 shrink-0" />
            ) : (
              <XCircle size={18} className="mt-0.5 shrink-0" />
            )}
            <span>
              {practiced.grade === 5
                ? 'You played the whole line from memory with no mistakes.'
                : `You made ${practiced.mistakes} mistake${practiced.mistakes === 1 ? '' : 's'}${practiced.hints ? ` and used ${practiced.hints} hint${practiced.hints === 1 ? '' : 's'}` : ''}. It will come back for review soon.`}
            </span>
          </div>
        )}

        {path.length > 0 && <Breadcrumb opening={o} path={path} onGo={go} />}

        {path.length === 0 ? (
          <section className="px-4 py-3 text-sm" data-testid="lesson-intro">
            <p className="mb-3 leading-relaxed">{o.summary}</p>
            <h3 className="mb-1 text-xs font-bold uppercase tracking-wide text-muted">Key ideas</h3>
            <ul className="mb-4 list-disc space-y-1 pl-5">
              {o.keyIdeas.map((k) => (
                <li key={k}>{k}</li>
              ))}
            </ul>
            <h3 className="mb-2 mt-4 text-xs font-bold uppercase tracking-wide text-muted">Videos</h3>
            <div className="mb-4">
              <VideoList openingId={o.id} openingName={o.name} max={2} />
            </div>
            <p className="text-muted">
              Step through the main line with <kbd className="rounded bg-raise px-1">→</kbd>. At every move
              you will see why it is played. When it is the opponent&apos;s turn you will see their likely
              replies.
            </p>
          </section>
        ) : (
          <section className="mx-4 my-2 rounded-card bg-panel-2 p-3 text-sm" data-testid="move-explanation">
            <div className="mb-1 flex flex-wrap items-center gap-1.5 font-mono text-xs text-muted">
              <span>
                {Math.ceil(node.ply / 2)}
                {node.ply % 2 === 1 ? '.' : '...'} <MoveText san={node.san} color={whoMoved(node.ply)} />
              </span>
              {node.avoid && (
                <span className="rounded bg-danger/20 px-1 font-sans font-bold text-danger-text">
                  not recommended
                </span>
              )}
              {kinds.map((k) => (
                <Chip key={k.id} title={k.help}>
                  {k.label}
                </Chip>
              ))}
            </div>
            <p className="leading-relaxed">{node.comment}</p>
            {node.plan && (
              <p
                className="mt-2 flex gap-2 rounded-control bg-accent/10 p-2 leading-relaxed"
                data-testid="plan"
              >
                <Lightbulb size={16} className="mt-0.5 shrink-0 text-accent" />
                <span>
                  <span className="font-bold text-accent">What to do: </span>
                  {node.plan}
                </span>
              </p>
            )}
          </section>
        )}

        {trap && (
          <div
            className="mx-4 mb-3 flex items-center gap-3 rounded-card border border-warn/50 bg-warn/10 p-3 text-sm"
            role="note"
            data-testid="trap-alert"
          >
            <Zap className="shrink-0 text-warn" size={20} />
            <div className="min-w-0 flex-1">
              <div className="font-bold text-warn">Trap alert: {trap.name}</div>
              <div className="text-xs text-muted">A known trap can start from here.</div>
            </div>
            <Button size="sm" onClick={() => setShowTrap(trap)}>
              Show the trap
            </Button>
          </div>
        )}

        {step?.mover === 'opponent' && (
          <TheirOptions options={step.options} onPick={(n) => setPath([...path, n.san])} />
        )}
        {step?.mover === 'user' && (
          <YourMove options={step.options} onPick={(n) => setPath([...path, n.san])} fen={node.fen} />
        )}

        <MoveGuide
          key={node.fen}
          node={node}
          side={o.side}
          freq={freq}
          onPick={(n) => setPath([...path, n.san])}
          onHover={setHover}
          onAnalyze={(fen) => navigate(`/analysis?fen=${encodeURIComponent(fen)}`)}
        />

        {atEnd && (
          <SummaryCard
            opening={o}
            seen={progress.seen}
            total={progress.total}
            hasNext={!!nextLeaf && leafKey(nextLeaf) !== leafKey(path)}
            // Land on the fork where the next unseen line begins, so the learner steps through it.
            onNext={() => nextLeaf && setPath(commonPrefix(path, nextLeaf))}
            onBranch={lastFork !== null ? () => setPath(path.slice(0, lastFork)) : null}
            onRestart={() => setPath([])}
            onPractice={startPractice}
          />
        )}

        {settings.learnEngine && (
          <div className="mb-2">
            <EngineLines
              fen={fen}
              lines={analysis.lines}
              depth={analysis.depth}
              searching={analysis.searching}
              multiPv={1}
              error={analysis.error}
            />
          </div>
        )}
      </div>

      <ControlsBar
        canBack={path.length > 0}
        canForward={!!step}
        onStart={actions.start}
        onBack={actions.back}
        onForward={actions.forward}
        onEnd={actions.end}
        onFlip={actions.flip}
      />
    </>
  );

  if (practice)
    return (
      <DrillSession
        title={`Practice: ${o.name}`}
        type="learn-practice"
        items={[practice.item]}
        onExit={() => setPractice(null)}
        onFinish={(out: SessionOutcome) => {
          const sum = summarize(out);
          void saveDrillSession({
            startedAt: out.startedAt,
            finishedAt: Date.now(),
            type: out.type,
            title: out.title,
            items: out.results.length,
            accuracy: sum.accuracy,
            linesMastered: sum.mastered,
            seconds: sum.seconds,
          });
          const r = out.results[0];
          if (r) setPracticed({ grade: r.grade, mistakes: r.mistakes, hints: r.hints });
          setPath(practice.path);
          setPractice(null);
        }}
      />
    );

  const evalResult =
    analysis.terminal?.kind === 'checkmate'
      ? analysis.terminal.winner === 'white'
        ? '1-0'
        : '0-1'
      : analysis.terminal
        ? '½-½'
        : undefined;

  return (
    <>
      <Workspace
        board={
          <BoardColumn
            store={store}
            white={{ name: o.side === 'white' ? 'You' : 'Opponent' }}
            black={{ name: o.side === 'black' ? 'You' : 'Opponent' }}
            movable="none"
            shapes={shapes}
            hideEvalBar={!settings.learnEngine}
            evalCp={best && best.score.kind === 'cp' ? best.score.value : null}
            evalMate={best && best.score.kind === 'mate' ? best.score.value : null}
            evalLoading={analysis.searching}
            evalResult={evalResult}
          />
        }
        panel={
          <PanelTabs
            mainLabel="Lesson"
            main={panel}
            analysis={
              <AnalysisTab
                fen={fen}
                last={analysisLast}
                ply={ply}
                named
                orientation={o.side}
                onHover={setAnalysisHover}
                repliesTitle="What players choose here"
              />
            }
          />
        }
      />
      {showTrap && <TrapPlayer trap={showTrap} open onClose={() => setShowTrap(null)} />}
    </>
  );
}

export function LessonPage() {
  const { id = '' } = useParams();
  const { data, error } = useRepertoire();
  if (error)
    return (
      <p role="alert" className="p-8 text-danger-text">
        Could not load the repertoire: {error}
      </p>
    );
  if (!data)
    return (
      <div className="mx-auto grid max-w-[1400px] gap-4 p-4 desk:grid-cols-[1fr_400px]" aria-busy="true">
        <Skeleton className="aspect-square max-h-[80vh] w-full" />
        <Skeleton className="h-96 w-full" />
      </div>
    );
  const o = getOpening(data, id);
  if (!o)
    return (
      <div className="mx-auto max-w-xl p-8">
        <div className="rounded-card bg-panel shadow-card">
          <EmptyState icon={SearchX} title="Lesson not found">
            There is no opening called “{id}”.{' '}
            <Link to="/learn" className="text-accent underline">
              Pick a lesson
            </Link>
            .
          </EmptyState>
        </div>
      </div>
    );
  const traps = o.traps.map((t) => getTrap(data, t)).filter((t): t is Trap => !!t);
  return <Lesson key={o.id} o={o} traps={traps} />;
}
