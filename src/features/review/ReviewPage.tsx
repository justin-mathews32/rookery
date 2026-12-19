import type { DrawShape } from '@lichess-org/chessground/draw';
import type { Key } from '@lichess-org/chessground/types';
import type { Square } from 'chess.js';
import { ArrowLeft, Eye, Loader2, RotateCcw, SearchX } from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { useStore } from 'zustand';
import { BoardColumn } from '@/components/board/BoardColumn';
import { ControlsBar } from '@/components/board/ControlsBar';
import { useBoardKeys } from '@/components/board/useBoardKeys';
import { Workspace } from '@/components/layout/Workspace';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { Segmented } from '@/components/ui/Segmented';
import { Skeleton } from '@/components/ui/Skeleton';
import { Tabs } from '@/components/ui/Tabs';
import { getGame, getReview, saveReview } from '@/db/gamesRepo';
import { recordActivity } from '@/db/progressRepo';
import { analyzePositions, type ReviewJob } from '@/engine/reviewEngine';
import { BOT_LEVELS } from '@/engine/bots';
import { loadCatalog } from '@/lib/catalog';
import { parsePgn, type ParsedPgn } from '@/lib/chess/moves';
import { formatPv } from '@/lib/chess/pv';
import type { SavedGame } from '@/lib/play/game';
import { CLASSIFICATION_LABEL, CLASSIFICATION_ORDER, buildReview, type GameReview } from '@/lib/review/build';
import { winPercent } from '@/lib/review/winProbability';
import { createGameStore } from '@/stores/gameStore';
import { toast } from '@/stores/toastStore';
import { AnalysisTab } from '@/components/analysis/AnalysisTab';
import { useSettings } from '@/stores/settingsStore';
import { ClassBadge, badgeSvg } from './ClassBadge';
import { EvalGraph } from './EvalGraph';

const BAD = new Set(['inaccuracy', 'mistake', 'miss', 'blunder']);

function evalText(l?: { kind: 'cp' | 'mate'; value: number }): string {
  if (!l) return '–';
  if (l.kind === 'mate') return `${l.value > 0 ? '' : '-'}M${Math.abs(l.value)}`;
  const v = l.value / 100;
  return `${v > 0 ? '+' : v < 0 ? '−' : ''}${Math.abs(v).toFixed(1)}`;
}

function Loaded({ game, parsed }: { game: SavedGame; parsed: ParsedPgn }) {
  const [params] = useSearchParams();
  const [depth, setDepth] = useState(16);
  const [review, setReview] = useState<GameReview | null>(null);
  const [progress, setProgress] = useState<{ done: number; total: number } | null>(null);
  const [cacheChecked, setCacheChecked] = useState(false);
  const job = useRef<ReviewJob>({ canceled: false });
  const [showBest, setShowBest] = useState(false);
  const analyzeArrows = useSettings((s) => s.analyzeArrows);
  const [hoverUci, setHoverUci] = useState<string | null>(null);
  const [retry, setRetry] = useState<{ ply: number; message: string | null } | null>(null);
  const autoStarted = useRef(false);

  const store = useMemo(() => {
    const s = createGameStore(parsed.startFen);
    s.setState({ moves: parsed.moves, ply: 0, orientation: game.userSide });
    return s;
  }, [parsed, game.userSide]);
  const ply = useStore(store, (s) => s.ply);

  const fensOf = useMemo(() => [parsed.startFen, ...parsed.moves.map((m) => m.fenAfter)], [parsed]);

  const build = useCallback(
    async (positions: GameReview['positions'], d: number) => {
      const cat = await loadCatalog().catch(() => null);
      const book =
        cat && parsed.startFen.startsWith('rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w')
          ? new Set(cat.byEpd.keys())
          : null;
      setReview(buildReview({ moves: parsed.moves, positions, bookEpds: book, depth: d }));
    },
    [parsed],
  );

  // A saved review, if there is one.
  useEffect(() => {
    let alive = true;
    if (game.id === undefined) return;
    getReview(game.id).then(async (row) => {
      if (!alive) return;
      if (row && row.positions.length === fensOf.length) {
        setDepth(row.depth);
        await build(row.positions, row.depth);
      }
      if (alive) setCacheChecked(true);
    });
    return () => {
      alive = false;
    };
  }, [game.id, fensOf, build]);

  const start = useCallback(async () => {
    job.current = { canceled: false };
    setProgress({ done: 0, total: fensOf.length });
    const positions = await analyzePositions(
      fensOf,
      depth,
      (done, total) => setProgress({ done, total }),
      job.current,
    );
    setProgress(null);
    if (!positions) return;
    if (game.id !== undefined) await saveReview({ gameId: game.id, depth, positions, createdAt: Date.now() });
    await build(positions, depth);
    void recordActivity('reviews');
  }, [fensOf, depth, game.id, build]);

  useEffect(() => {
    if (
      cacheChecked &&
      !review &&
      params.get('auto') === '1' &&
      !autoStarted.current &&
      parsed.moves.length >= 2
    ) {
      autoStarted.current = true;
      void start();
    }
  }, [cacheChecked, review, params, start, parsed.moves.length]);

  const actions = useMemo(
    () => ({
      back: () => {
        setShowBest(false);
        store.getState().step(-1);
      },
      forward: () => {
        setShowBest(false);
        store.getState().step(1);
      },
      start: () => {
        setShowBest(false);
        store.getState().toStart();
      },
      end: () => {
        setShowBest(false);
        store.getState().toEnd();
      },
      flip: () => store.getState().flip(),
    }),
    [store],
  );
  useBoardKeys(actions);

  const goTo = (p: number) => {
    setShowBest(false);
    setRetry(null);
    store.getState().goTo(p);
  };

  const move = review && ply > 0 ? review.moves[ply - 1] : undefined;
  const rec = ply > 0 ? parsed.moves[ply - 1] : undefined;
  const posLine = review?.positions[ply]?.lines[0];

  const bestSan = (m: typeof move) => {
    if (!m?.bestUci || !rec) return null;
    return formatPv(rec.fenBefore, [m.bestUci], 1).san[0] ?? null;
  };

  const shapes = useMemo<DrawShape[]>(() => {
    const out: DrawShape[] = [];
    if (retry) return out;
    if (move && rec)
      out.push({ orig: rec.to as Key, customSvg: { html: badgeSvg(move.classification), center: 'orig' } });
    // The best move is drawn when you press "Show best move", or when engine arrows are switched on.
    if ((showBest || analyzeArrows) && move?.bestUci)
      out.push({
        orig: move.bestUci.slice(0, 2) as Key,
        dest: move.bestUci.slice(2, 4) as Key,
        brush: 'blue',
      });
    if (analyzeArrows && hoverUci)
      out.push({ orig: hoverUci.slice(0, 2) as Key, dest: hoverUci.slice(2, 4) as Key, brush: 'green' });
    return out;
  }, [move, rec, showBest, retry, analyzeArrows, hoverUci]);

  const startRetry = () => {
    if (!move || !rec) return;
    setShowBest(false);
    store.getState().goTo(ply - 1);
    setRetry({ ply, message: null });
  };

  const retryIntercept = useCallback(
    (from: Square, to: Square) => {
      if (!retry || !review) return false;
      const a = review.moves[retry.ply - 1]!;
      const before = review.positions[retry.ply - 1]!.lines;
      const uci = from + to;
      const mover = parsed.moves[retry.ply - 1]!.color === 'w' ? 'white' : 'black';
      const win = (l: { kind: 'cp' | 'mate'; value: number }) => {
        const w = l.kind === 'mate' ? (l.value > 0 ? 100 : 0) : winPercent(l.value);
        return mover === 'white' ? w : 100 - w;
      };
      const hit = before.find((l) => l.pv[0]?.startsWith(uci));
      const bestWin = before[0] ? win(before[0]) : a.winBest;
      const ok = !!hit && bestWin - win(hit) < 5;
      if (ok) {
        setRetry(null);
        toast('Correct! That is a strong move.', 'success');
        store.getState().goTo(retry.ply - 1);
      } else {
        setRetry({ ...retry, message: 'Not quite. Try again, or press Show best move.' });
      }
      return false; // the board never changes during a retry
    },
    [retry, review, parsed.moves, store],
  );

  const you = game.userSide;
  const opponentName = BOT_LEVELS.find((l) => l.id === game.botLevel)?.name ?? 'Opponent';
  const names = {
    white: you === 'white' ? 'You' : opponentName,
    black: you === 'black' ? 'You' : opponentName,
  };

  const summary = review && (
    <div className="p-4 text-sm" data-testid="review-summary">
      <div className="mb-4 grid grid-cols-2 gap-3">
        {(['white', 'black'] as const).map((side) => (
          <div
            key={side}
            className="rounded-card bg-panel-2 p-3 text-center"
            data-testid={`accuracy-${side}`}
          >
            <div className="text-xs text-muted">{names[side]}</div>
            <div className="text-3xl font-extrabold tabular-nums">
              {review.accuracy[side] === null ? '–' : review.accuracy[side]!.toFixed(1)}
              <span className="text-base text-muted">%</span>
            </div>
            <div className="text-xs text-muted">accuracy</div>
          </div>
        ))}
      </div>
      <EvalGraph whiteWin={review.whiteWin} current={ply} moves={review.moves} onSelect={goTo} />
      <table className="mt-4 w-full" data-testid="class-counts">
        <thead>
          <tr className="text-xs text-muted">
            <th className="py-1 text-left font-semibold">Move quality</th>
            <th className="w-16 text-right font-semibold">{names.white}</th>
            <th className="w-16 text-right font-semibold">{names.black}</th>
          </tr>
        </thead>
        <tbody>
          {CLASSIFICATION_ORDER.map((c) => (
            <tr key={c} className="border-t border-line">
              <td className="flex items-center gap-2 py-1.5">
                <ClassBadge c={c} size={18} /> {CLASSIFICATION_LABEL[c]}
              </td>
              <td className="text-right tabular-nums" data-testid={`count-white-${c}`}>
                {review.counts.white[c]}
              </td>
              <td className="text-right tabular-nums" data-testid={`count-black-${c}`}>
                {review.counts.black[c]}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      {review.keyMoments.length > 0 && (
        <section className="mt-5" data-testid="key-moments">
          <h3 className="mb-2 text-xs font-bold uppercase tracking-wide text-muted">Key moments</h3>
          <ul className="flex flex-col gap-1">
            {review.keyMoments.map((p) => {
              const m = review.moves[p - 1]!;
              const r = parsed.moves[p - 1]!;
              return (
                <li key={p}>
                  <button
                    onClick={() => goTo(p)}
                    className="flex w-full items-center gap-2 rounded-control px-2 py-1.5 text-left hover:bg-raise"
                  >
                    <ClassBadge c={m.classification} size={18} />
                    <span className="font-mono text-xs text-muted">
                      {Math.ceil(p / 2)}
                      {p % 2 ? '.' : '...'}
                    </span>
                    <span className="font-semibold">{r.san}</span>
                    <span className="ml-auto text-xs text-muted">
                      {CLASSIFICATION_LABEL[m.classification]}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </section>
      )}
    </div>
  );

  const movesTab = review && (
    <div>
      <div className="mx-3 my-3 rounded-card bg-panel-2 p-3 text-sm" data-testid="move-info">
        {!move || !rec ? (
          <p className="text-muted">
            Step through the game with ▶ or the arrow keys. Every move is graded here.
          </p>
        ) : (
          <>
            <div className="mb-1 flex items-center gap-2 font-bold">
              <ClassBadge c={move.classification} />
              <span className="font-mono">{rec.san}</span>
              <span className="font-normal text-muted">
                is {/^[aeiou]/i.test(CLASSIFICATION_LABEL[move.classification]) ? 'an' : 'a'}{' '}
                {CLASSIFICATION_LABEL[move.classification].toLowerCase()}
              </span>
              <span className="ml-auto font-mono text-xs text-muted" data-testid="pos-eval">
                {evalText(posLine)}
              </span>
            </div>
            {BAD.has(move.classification) && bestSan(move) && (
              <p className="text-muted">
                The best move was <b className="font-mono text-ink">{bestSan(move)}</b>. You lost about{' '}
                {move.drop.toFixed(0)}% win chance.
              </p>
            )}
            <div className="mt-2 flex flex-wrap gap-2">
              <Button size="sm" onClick={() => setShowBest((v) => !v)} disabled={!move.bestUci}>
                <Eye size={14} /> {showBest ? 'Hide' : 'Show'} best move
              </Button>
              {BAD.has(move.classification) && (
                <Button size="sm" onClick={startRetry}>
                  <RotateCcw size={14} /> Retry
                </Button>
              )}
            </div>
          </>
        )}
        {retry && (
          <p className="mt-2 rounded-control bg-accent/10 p-2" role="status" data-testid="retry-note">
            {retry.message ?? 'Your turn: find a better move than the one that was played.'}
          </p>
        )}
      </div>
      <ol className="grid grid-cols-[2.5rem_1fr_1fr] gap-y-0.5 px-2 pb-3" data-testid="review-moves">
        {Array.from({ length: Math.ceil(parsed.moves.length / 2) }, (_, row) => {
          const cell = (i: number) => {
            const r = parsed.moves[i];
            const a = review.moves[i];
            if (!r || !a) return <span />;
            return (
              <button
                onClick={() => goTo(i + 1)}
                aria-current={ply === i + 1 ? 'true' : undefined}
                className={`flex items-center gap-1.5 rounded px-2 py-1 text-left text-sm font-semibold ${ply === i + 1 ? 'bg-raise-2' : 'hover:bg-raise'}`}
              >
                <ClassBadge c={a.classification} size={16} />
                {r.san}
              </button>
            );
          };
          return (
            <li key={row} className="contents">
              <span className="py-1 pr-1 text-right text-sm text-muted">{row + 1}.</span>
              {cell(row * 2)}
              {cell(row * 2 + 1)}
            </li>
          );
        })}
      </ol>
    </div>
  );

  const analyze = (
    <div className="p-5" data-testid="analyze-panel">
      <h2 className="mb-1 text-lg font-bold">Analyze this game</h2>
      <p className="mb-4 text-sm text-muted">
        Stockfish checks every move, then grades each one and works out accuracy for both sides.{' '}
        {parsed.moves.length} moves.
      </p>
      {parsed.moves.length < 2 ? (
        <p className="text-sm text-warn">This game is too short to review.</p>
      ) : progress ? (
        <div>
          <div
            role="progressbar"
            aria-valuemin={0}
            aria-valuemax={progress.total}
            aria-valuenow={progress.done}
            className="mb-2 h-3 overflow-hidden rounded-full bg-raise"
            data-testid="review-progress"
          >
            <div
              className="h-full rounded-full bg-accent transition-[width]"
              style={{ width: `${(progress.done / progress.total) * 100}%` }}
            />
          </div>
          <p className="mb-3 flex items-center gap-2 text-sm text-muted">
            <Loader2 size={14} className="animate-spin" /> Position {progress.done} of {progress.total}
          </p>
          <Button onClick={() => (job.current.canceled = true)}>Cancel</Button>
        </div>
      ) : (
        <>
          <div className="mb-4">
            <div className="mb-1 text-xs font-bold uppercase tracking-wide text-muted">Depth</div>
            <Segmented
              label="Analysis depth"
              value={depth}
              onChange={setDepth}
              options={[12, 14, 16, 18].map((d) => ({ value: d, label: String(d) }))}
            />
            <p className="mt-1 text-xs text-muted">
              Deeper is more accurate but slower. 16 is a good balance.
            </p>
          </div>
          <Button variant="primary" size="lg" onClick={() => void start()}>
            Analyze game
          </Button>
        </>
      )}
    </div>
  );

  const evalCp = posLine && posLine.kind === 'cp' ? posLine.value : null;
  const evalMate = posLine && posLine.kind === 'mate' ? posLine.value : null;

  return (
    <Workspace
      board={
        <BoardColumn
          store={store}
          white={{ name: names.white, bot: you !== 'white' && game.botLevel !== 'imported' }}
          black={{ name: names.black, bot: you !== 'black' && game.botLevel !== 'imported' }}
          movable={retry ? (parsed.moves[retry.ply - 1]!.color === 'w' ? 'white' : 'black') : 'none'}
          intercept={retryIntercept}
          shapes={shapes}
          hideEvalBar={!review}
          evalCp={evalCp}
          evalMate={evalMate}
        />
      }
      panel={
        <>
          <div className="flex items-center gap-3 border-b border-line px-4 py-3">
            <Link
              to="/review"
              aria-label="Back to games"
              className="rounded p-1 text-muted hover:bg-raise hover:text-ink"
            >
              <ArrowLeft size={18} />
            </Link>
            <div className="min-w-0">
              <h1 className="truncate text-lg font-extrabold">Game review</h1>
              <div className="truncate text-xs text-muted">
                {names.white} vs {names.black} · {game.result === '*' ? 'result unknown' : game.result}
              </div>
            </div>
          </div>
          {review ? (
            <Tabs
              tabs={[
                { id: 'summary', label: 'Summary', content: summary },
                { id: 'moves', label: 'Moves', content: movesTab },
                {
                  id: 'insights',
                  label: 'Analysis',
                  content: (
                    <AnalysisTab
                      scroll={false}
                      fen={fensOf[ply] ?? parsed.startFen}
                      last={
                        rec
                          ? { fenBefore: rec.fenBefore, san: rec.san, uci: rec.uci, color: rec.color }
                          : null
                      }
                      ply={ply}
                      orientation={store.getState().orientation}
                      arrowsToggle
                      onHover={setHoverUci}
                    />
                  ),
                },
              ]}
            />
          ) : (
            <div className="thin-scroll min-h-0 flex-1 overflow-y-auto">
              {cacheChecked ? analyze : <Skeleton className="m-4 h-40" />}
            </div>
          )}
          <ControlsBar
            canBack={ply > 0}
            canForward={ply < parsed.moves.length}
            onStart={actions.start}
            onBack={actions.back}
            onForward={actions.forward}
            onEnd={actions.end}
            onFlip={actions.flip}
          />
        </>
      }
    />
  );
}

export function ReviewPage() {
  const { gameId = '' } = useParams();
  const [state, setState] = useState<{ game: SavedGame; parsed: ParsedPgn } | null | 'missing'>(null);
  useEffect(() => {
    let alive = true;
    getGame(Number(gameId)).then((g) => {
      if (!alive) return;
      const parsed = g ? parsePgn(g.pgn) : null;
      setState(g && parsed ? { game: g, parsed } : 'missing');
    });
    return () => {
      alive = false;
    };
  }, [gameId]);

  if (state === null)
    return (
      <div className="mx-auto grid max-w-[1400px] gap-4 p-4 desk:grid-cols-[1fr_400px]" aria-busy="true">
        <Skeleton className="aspect-square max-h-[80vh] w-full" />
        <Skeleton className="h-96 w-full" />
      </div>
    );
  if (state === 'missing')
    return (
      <div className="mx-auto max-w-xl p-8">
        <div className="rounded-card bg-panel shadow-card">
          <EmptyState icon={SearchX} title="Game not found">
            That game is not in your history.{' '}
            <Link to="/review" className="text-accent underline">
              Choose a game to review
            </Link>
            .
          </EmptyState>
        </div>
      </div>
    );
  return <Loaded key={state.game.id} game={state.game} parsed={state.parsed} />;
}
