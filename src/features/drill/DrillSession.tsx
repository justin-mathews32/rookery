import type { DrawShape } from '@lichess-org/chessground/draw';
import type { Key } from '@lichess-org/chessground/types';
import type { PieceSymbol, Square } from 'chess.js';
import {
  CheckCircle2,
  ChevronRight,
  Flag,
  Lightbulb,
  RotateCcw,
  Undo2,
  ArrowDownUp,
  XCircle,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { playSound } from '@/audio/sounds';
import { BoardColumn } from '@/components/board/BoardColumn';
import { MoveList } from '@/components/board/MoveList';
import { WhyMove } from '@/components/board/WhyMove';
import { useStore } from 'zustand';
import { AnalysisTab, PanelTabs } from '@/components/analysis/AnalysisTab';
import { Workspace } from '@/components/layout/Workspace';
import { Button } from '@/components/ui/Button';
import type { TreeNode } from '@/data/types';
import { savedCardId, savedToTree } from '@/lib/explore/saved';
import { gradeCard, recordMistake } from '@/db/srsRepo';
import { recordActivity } from '@/db/progressRepo';
import {
  chainTree,
  giveUp,
  hintDetail,
  MAX_HINT_LEVEL,
  playOpponentMove,
  playUserMove,
  runGrade,
  sanFromMove,
  sanToSquares,
  startRun,
  takeBack,
  takeHint,
  type DrillRunState,
} from '@/lib/drill/run';
import { lineId } from '@/lib/drill/queue';
import { seededRng } from '@/lib/repertoire/tree';
import { isMastered, type Grade } from '@/lib/srs/scheduler';
import { createGameStore, fenAtPly, viewedFen } from '@/stores/gameStore';
import type { DrillItem } from './items';

export interface ItemResult {
  label: string;
  kind: DrillItem['kind'];
  grade: Grade;
  mistakes: number;
  hints: number;
  userMoves: number;
  correctFirstTry: number;
  seconds: number;
  openingId: string;
  /** The line as SAN, for review lists. */
  line: string;
  nextIntervalDays: number | null;
  mastered: boolean;
}

export interface SessionOutcome {
  title: string;
  type: string;
  startedAt: number;
  results: ItemResult[];
}

function itemOpeningId(item: DrillItem): string {
  if (item.kind === 'trap') return item.trap.openingId;
  if (item.kind === 'line') return item.opening.id;
  if (item.kind === 'saved') return 'explore';
  return item.q.opening.id;
}

function rootFor(item: DrillItem): {
  root: TreeNode;
  side: 'white' | 'black';
  opts: Parameters<typeof startRun>[2];
} {
  if (item.kind === 'line')
    return { root: item.opening.tree, side: item.opening.side, opts: { forced: item.forced } };
  if (item.kind === 'saved')
    return { root: savedToTree(item.saved), side: item.saved.side, opts: { oneMove: true } };
  if (item.kind === 'position')
    return {
      root: item.q.opening.tree,
      side: item.q.opening.side,
      opts: { from: item.q.path, oneMove: true },
    };
  const sans = item.trap.moves.split(' ');
  const root = chainTree(sans, (san, i) =>
    i === item.trap.baitPly
      ? `${san} is the bait. It looks natural, but it sets the trap.`
      : `${san} keeps the trap alive.`,
  );
  return { root, side: item.trap.springer, opts: {} };
}

function Item({
  item,
  idx,
  total,
  title,
  doneCount,
  onResult,
  onNext,
  onExit,
  onRestart,
}: {
  item: DrillItem;
  idx: number;
  total: number;
  title: string;
  doneCount: number;
  onResult: (r: ItemResult) => void;
  onNext: () => void;
  onExit: () => void;
  onRestart: () => void;
}) {
  const [rng] = useState(() => seededRng((Date.now() ^ (idx * 7919)) & 0xffffffff));
  const first = useMemo(() => rootFor(item), [item]);
  const [store] = useState(() => {
    const s = createGameStore();
    s.setState({ orientation: first.side });
    if (item.kind === 'position') s.getState().loadSan(item.q.path);
    if (item.kind === 'saved') s.getState().reset(item.saved.fen);
    return s;
  });
  const [run, setRun] = useState<DrillRunState>(() => startRun(first.root, first.side, first.opts));
  const runRef = useRef(run);
  // The run as it was before each of the learner's accepted moves, for "Take back".
  const historyRef = useRef<DrillRunState[]>([]);
  const [canTakeBack, setCanTakeBack] = useState(false);
  const [result, setResult] = useState<ItemResult | null>(null);
  const [flash, setFlash] = useState<'good' | null>(null);
  const [fx, setFx] = useState<{ kind: 'good' | 'bad'; id: number } | null>(null);
  const [itemStartedAt] = useState(() => Date.now());
  const [analysisHover, setAnalysisHover] = useState<string | null>(null);
  const saved = useRef(false);

  const set = useCallback((r: DrillRunState) => {
    runRef.current = r;
    setRun(r);
  }, []);

  const applySan = useCallback(
    (san: string) => {
      const sq = sanToSquares(viewedFen(store.getState()), san);
      if (sq)
        store
          .getState()
          .makeMove(sq.from as Square, sq.to as Square, sq.promotion as PieceSymbol | undefined);
    },
    [store],
  );

  // The opponent answers after a short pause.
  useEffect(() => {
    if (run.status !== 'opponent') return;
    const t = setTimeout(() => {
      const next = playOpponentMove(runRef.current, rng);
      if (next.node !== runRef.current.node) applySan(next.node.san);
      set(next);
    }, 520);
    return () => clearTimeout(t);
  }, [run.status, run.path.length, rng, applySan, set]);

  // Record the result when the item finishes.
  useEffect(() => {
    if (run.status !== 'done' || saved.current) return;
    saved.current = true;
    const grade = runGrade(run);
    const base: ItemResult = {
      label: item.label,
      kind: item.kind,
      grade,
      mistakes: run.mistakes,
      hints: run.hints + run.softHints,
      userMoves: run.userMoves,
      correctFirstTry: run.correctFirstTry,
      seconds: Math.round((Date.now() - itemStartedAt) / 1000),
      openingId: itemOpeningId(item),
      line: run.path.join(' '),
      nextIntervalDays: null,
      mastered: false,
    };
    const attempt = {
      mistakes: run.mistakes,
      moves: run.userMoves,
      firstTry: run.correctFirstTry,
      gaveUp: run.gaveUp,
    };
    void (async () => {
      let final = base;
      if (item.kind === 'line') {
        const id = item.lineId ?? lineId(item.opening.id, run.path);
        const card = await gradeCard(id, 'line', item.opening.id, grade, attempt);
        final = { ...base, nextIntervalDays: card.interval, mastered: isMastered(card) };
      } else if (item.kind === 'saved') {
        const card = await gradeCard(savedCardId(item.saved.epd), 'position', 'explore', grade, attempt);
        final = { ...base, nextIntervalDays: card.interval, mastered: isMastered(card) };
      } else if (item.kind === 'trap') {
        const card = await gradeCard(`trap:${item.trap.id}`, 'trap', item.trap.openingId, grade, attempt);
        final = { ...base, nextIntervalDays: card.interval, mastered: isMastered(card) };
      }
      await recordActivity('drills');
      setResult(final);
      onResult(final);
    })();
  }, [run, item, onResult, itemStartedAt]);

  const intercept = useCallback(
    (from: Square, to: Square, promotion?: PieceSymbol) => {
      const cur = runRef.current;
      if (cur.status !== 'user') return false;
      const san = sanFromMove(cur.node.fen, from, to, promotion);
      const next = playUserMove(cur, san, to);
      const accepted = next.path.length > cur.path.length;
      if (!accepted) {
        void playSound('notify');
        setFx({ kind: 'bad', id: Date.now() });
        if (next.pending && next.mistakes > cur.mistakes) {
          const oid = itemOpeningId(item);
          if (item.kind !== 'saved')
            void recordMistake({
              openingId: oid,
              ply: cur.node.ply + 1,
              wrong: san ?? '',
              correct: next.pending.correct.san,
            });
        }
      } else {
        historyRef.current = [...historyRef.current, cur];
        setCanTakeBack(true);
        setFlash('good');
        setFx({ kind: 'good', id: Date.now() });
        setTimeout(() => setFlash(null), 700);
      }
      set(next);
      return accepted;
    },
    [item, set],
  );

  const takeBackMove = useCallback(() => {
    const before = historyRef.current[historyRef.current.length - 1];
    if (!before || runRef.current.status === 'done') return;
    historyRef.current = historyRef.current.slice(0, -1);
    setCanTakeBack(historyRef.current.length > 0);
    const next = takeBack(runRef.current, before);
    store.getState().loadSan(next.path);
    set(next);
  }, [store, set]);

  const pending = run.pending;
  const hint = hintDetail(run);
  const squareClasses = useMemo(() => {
    const m = new Map<Key, string>();
    if (pending?.wrongSquare) m.set(pending.wrongSquare as Key, 'wrong');
    // Hint levels 1 and 2 mark the piece and then the square, without saying the move.
    if (hint && hint.level < 3) {
      m.set(hint.from as Key, 'hint-from');
      if (hint.to) m.set(hint.to as Key, 'hint-to');
    }
    return m;
  }, [pending, hint]);
  const shapes = useMemo<DrawShape[]>(() => {
    const out: DrawShape[] = [];
    if (pending) {
      const sq = sanToSquares(run.node.fen, pending.correct.san);
      if (sq) out.push({ orig: sq.from as Key, dest: sq.to as Key, brush: 'green' });
    }
    // A move previewed from the Analysis tab.
    if (analysisHover)
      out.push({
        orig: analysisHover.slice(0, 2) as Key,
        dest: analysisHover.slice(2, 4) as Key,
        brush: 'green',
      });
    return out;
  }, [pending, run.node.fen, analysisHover]);

  const side = run.side;
  const lastItem = idx + 1 >= total;
  const game = useStore(store);
  const you = side === 'white' ? 'white' : 'black';
  const lastPlayed = game.ply > 0 ? game.moves[game.ply - 1] : undefined;
  const analysisLast = useMemo(
    () =>
      lastPlayed
        ? {
            fenBefore: fenAtPly(game.startFen, game.moves, game.ply - 1),
            san: lastPlayed.san,
            uci: lastPlayed.uci,
            color: lastPlayed.color,
          }
        : null,
    [lastPlayed, game.startFen, game.moves, game.ply],
  );

  const panel = (
    <>
      <div className="border-b border-line px-4 py-3">
        <div className="flex items-center justify-between gap-2">
          <h1 className="truncate text-lg font-extrabold">{title}</h1>
          <button
            onClick={onExit}
            className="rounded px-2 py-1 text-xs text-muted hover:bg-raise hover:text-ink"
          >
            End session
          </button>
        </div>
        <div className="mt-1 flex items-center gap-2 text-xs text-muted" data-testid="drill-progress">
          <span>
            {item.kind === 'trap'
              ? 'Trap'
              : item.kind === 'position' || item.kind === 'saved'
                ? 'Position'
                : 'Line'}{' '}
            {idx + 1} of {total}
          </span>
          <span className="flex flex-1 gap-1" aria-hidden="true">
            {Array.from({ length: total }, (_, i) => (
              <span
                key={i}
                className={`h-1.5 flex-1 rounded-full ${i < doneCount ? 'bg-accent' : i === idx ? 'bg-ink/60' : 'bg-line'}`}
              />
            ))}
          </span>
        </div>
      </div>

      <div className="thin-scroll min-h-0 flex-1 overflow-y-auto p-4">
        <p className="mb-3 text-sm font-semibold" data-testid="item-label">
          {item.label}
        </p>

        {!result && (
          <>
            <div
              data-testid="drill-status"
              role="status"
              className={`mb-3 rounded-card p-3 text-sm ${
                pending ? 'border border-danger/50 bg-danger/10' : flash ? 'bg-accent/15' : 'bg-panel-2'
              }`}
            >
              {pending ? (
                <>
                  {pending.wrong === '' ? (
                    <span className="flex gap-2">
                      <Lightbulb size={18} className="shrink-0 text-warn" />
                      <span>
                        Hint: play <b className="font-mono">{pending.correct.san}</b>. The arrow shows it.
                        Hints lower your score for this line.
                      </span>
                    </span>
                  ) : (
                    <span className="flex gap-2">
                      <XCircle size={18} className="shrink-0 text-danger-text" />
                      <span>
                        {pending.alsoGood ? (
                          <>
                            <b className="font-mono">{pending.wrong}</b> is also a good move, but this card is
                            about a different line.{' '}
                          </>
                        ) : (
                          <>
                            <b className="font-mono">{pending.wrong}</b>{' '}
                            {item.kind === 'saved'
                              ? 'is not one of the moves Stockfish recommends here.'
                              : 'is not the book move.'}{' '}
                          </>
                        )}
                        <b className="font-mono">{pending.correct.san}</b>{' '}
                        {item.kind === 'saved' ? 'is a move Stockfish recommends.' : 'is the book move.'} Play
                        it to continue.
                      </span>
                    </span>
                  )}
                  <WhyMove fen={run.node.fen} node={pending.correct} className="mt-3" />
                </>
              ) : run.status === 'opponent' ? (
                <span className="text-muted">Opponent is thinking…</span>
              ) : flash ? (
                <span className="flex items-center gap-2 font-semibold text-accent">
                  <CheckCircle2 size={18} /> Correct
                </span>
              ) : (
                <span>
                  Your move as <b>{you === 'white' ? 'White' : 'Black'}</b>.{' '}
                  {item.kind === 'saved'
                    ? 'Find the best move here. Stockfish approved moves count.'
                    : item.kind === 'position'
                      ? 'What is the book move here?'
                      : 'Play the next move of the line from memory.'}
                  {hint && hint.level < 3 && (
                    <span className="mt-2 flex gap-2 text-warn" data-testid="hint-text">
                      <Lightbulb size={16} className="mt-0.5 shrink-0" />
                      <span>
                        Hint {hint.level} of {MAX_HINT_LEVEL}:{' '}
                        {hint.level === 1
                          ? `move your ${hint.piece} (the glowing square).`
                          : `move your ${hint.piece} from the glowing square to the marked square.`}
                      </span>
                    </span>
                  )}
                </span>
              )}
            </div>
            <div className="flex gap-2">
              <Button
                size="sm"
                disabled={run.status !== 'user' || !!run.pending || run.hintLevel >= MAX_HINT_LEVEL}
                onClick={() => set(takeHint(runRef.current))}
                title="Each press gives more help: the piece, then the square, then the full move. More help lowers your score for the line."
              >
                <Lightbulb size={14} /> Hint
                {run.hintLevel > 0 && run.hintLevel < MAX_HINT_LEVEL
                  ? ` (${run.hintLevel}/${MAX_HINT_LEVEL})`
                  : ''}
              </Button>
              <Button
                size="sm"
                variant="ghost"
                disabled={run.status === 'done'}
                onClick={() => set(giveUp(runRef.current))}
              >
                <Flag size={14} /> Give up
              </Button>
            </div>
            <div className="mt-2 flex flex-wrap gap-2" role="group" aria-label="Board controls">
              <Button
                size="sm"
                variant="ghost"
                disabled={!canTakeBack || run.status !== 'user'}
                onClick={takeBackMove}
                title="Go back one move. Mistakes and hints you already used still count."
              >
                <Undo2 size={14} /> Take back
              </Button>
              <Button size="sm" variant="ghost" onClick={onRestart} title="Start this line again from move 1">
                <RotateCcw size={14} /> Restart
              </Button>
              <Button
                size="sm"
                variant="ghost"
                onClick={() => store.getState().flip()}
                title="Turn the board around"
              >
                <ArrowDownUp size={14} /> Flip
              </Button>
            </div>
          </>
        )}

        {result && (
          <div
            data-testid="item-result"
            className="rounded-card border border-accent/40 bg-panel-2 p-4 text-sm"
          >
            <div className="mb-2 flex items-center gap-2 text-base font-bold">
              {result.grade >= 4 ? (
                <CheckCircle2 className="text-accent" size={20} />
              ) : (
                <XCircle className="text-warn" size={20} />
              )}
              {result.grade === 5
                ? 'Perfect!'
                : result.grade >= 3
                  ? 'Good, keep practicing'
                  : 'Needs more practice'}
            </div>
            <p className="mb-2 text-muted">
              {result.kind === 'position' || result.kind === 'saved' ? 'Position' : 'Line'}:{' '}
              <span className="font-mono">{result.line || '—'}</span>
            </p>
            <p>
              {result.mistakes === 0 && result.hints === 0
                ? 'No mistakes.'
                : `${result.mistakes} mistake${result.mistakes === 1 ? '' : 's'}${result.hints ? `, ${result.hints} hint` : ''}.`}
              {result.nextIntervalDays !== null && (
                <span className="text-muted">
                  {' '}
                  You will see it again in {result.nextIntervalDays} day
                  {result.nextIntervalDays === 1 ? '' : 's'}.
                </span>
              )}
            </p>
            <Button variant="primary" className="mt-3" onClick={onNext}>
              {lastItem ? 'Finish session' : 'Next'} <ChevronRight size={16} />
            </Button>
          </div>
        )}

        <div className="sr-only" aria-live="polite">
          {game.moves.length > 0
            ? `${game.moves[game.moves.length - 1]!.color === 'w' ? 'White' : 'Black'} played ${game.moves[game.moves.length - 1]!.san}`
            : ''}
        </div>
        <div className="mt-4 rounded-card bg-panel-2">
          <MoveList
            moves={game.moves}
            ply={game.ply}
            startFen={game.startFen}
            onSelect={() => undefined}
            readOnly
          />
        </div>
      </div>
    </>
  );

  return (
    <Workspace
      board={
        <BoardColumn
          store={store}
          white={{ name: side === 'white' ? 'You' : 'Opponent' }}
          black={{ name: side === 'black' ? 'You' : 'Opponent' }}
          hideEvalBar
          movable={run.status === 'user' ? side : 'none'}
          intercept={intercept}
          shapes={shapes}
          squareClasses={squareClasses}
          fx={fx}
        />
      }
      panel={
        <PanelTabs
          mainLabel="Drill"
          main={panel}
          analysis={
            <AnalysisTab
              fen={viewedFen(game)}
              last={analysisLast}
              ply={game.ply}
              named={item.kind !== 'saved'}
              orientation={side}
              onHover={setAnalysisHover}
              repliesTitle="What players choose here"
              recommendationHidden={
                run.status === 'user' && !run.pending && !result
                  ? 'Hidden while it is your move, so it does not give the answer away. It appears once you have answered, or when the line is finished.'
                  : null
              }
            />
          }
        />
      }
    />
  );
}

export function DrillSession({
  title,
  type,
  items,
  onFinish,
  onExit,
}: {
  title: string;
  type: string;
  items: DrillItem[];
  onFinish: (o: SessionOutcome) => void;
  onExit: () => void;
}) {
  const [startedAt] = useState(() => Date.now());
  const [idx, setIdx] = useState(0);
  // Bumped by "Restart" so the current line starts over from move 1.
  const [attempt, setAttempt] = useState(0);
  const [results, setResults] = useState<ItemResult[]>([]);
  const resultsRef = useRef<ItemResult[]>([]);
  const onResult = useCallback((r: ItemResult) => {
    resultsRef.current = [...resultsRef.current, r];
    setResults(resultsRef.current);
  }, []);
  const next = () => {
    if (idx + 1 < items.length) setIdx(idx + 1);
    else onFinish({ title, type, startedAt, results: resultsRef.current });
  };
  return (
    <Item
      key={`${idx}-${attempt}`}
      item={items[idx]!}
      idx={idx}
      total={items.length}
      title={title}
      doneCount={results.length}
      onResult={onResult}
      onNext={next}
      onExit={onExit}
      onRestart={() => setAttempt((a) => a + 1)}
    />
  );
}
