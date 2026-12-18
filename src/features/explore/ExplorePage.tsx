import { BookOpenCheck, Compass, RotateCcw, Swords, Users } from 'lucide-react';
import type { DrawShape } from '@lichess-org/chessground/draw';
import type { Key } from '@lichess-org/chessground/types';
import type { PieceSymbol, Square } from 'chess.js';
import { useEffect, useMemo, useState } from 'react';
import { useStore } from 'zustand';
import { BoardColumn } from '@/components/board/BoardColumn';
import { ControlsBar } from '@/components/board/ControlsBar';
import { MoveList } from '@/components/board/MoveList';
import { useBoardKeys } from '@/components/board/useBoardKeys';
import { Workspace } from '@/components/layout/Workspace';
import { Button } from '@/components/ui/Button';
import { Chip } from '@/components/ui/Chip';
import { Segmented } from '@/components/ui/Segmented';
import { epdOfFen, loadCatalog, nameForMoves, type Catalog } from '@/lib/catalog';
import { theoryStatus } from '@/lib/explore/theory';
import { pickWeighted } from '@/lib/explore/replies';
import { fenAtPly } from '@/stores/gameStore';
import { createGameStore, viewedFen } from '@/stores/gameStore';
import { getBand } from '@/lib/explorer';
import { useSettings } from '@/stores/settingsStore';
import { MoveCheckCard } from './MoveCheckCard';
import { RecommendCard } from './RecommendCard';
import { useReplyQuality } from './useReplyQuality';
import { analyzePosition } from '@/engine/exploreEngine';
import type { ReplyQuality } from '@/lib/explore/mistakes';
import { Chess } from 'chess.js';
import { SaveToReview } from './SaveToReview';
import { getSavedPosition, removeSavedPosition, savePosition } from '@/db/savedPositionsRepo';
import { buildSaved, epdOf as savedEpd, type SavedPosition } from '@/lib/explore/saved';
import { toast } from '@/stores/toastStore';
import { usePlayedMoveScore, usePositionAnalysis } from './usePositionAnalysis';
import { positionStatus, type DatabaseState } from '@/lib/explore/status';
import { recommend } from '@/lib/explore/recommend';
import { RepliesPanel } from './RepliesPanel';
import { useMoveCheck, type MoveToCheck } from './useMoveCheck';
import { useReplies } from './useReplies';

// One store for the lifetime of the app, so the position survives visiting other pages.
const exploreStore = createGameStore();

type Mode = 'both' | 'practice';

const START_PLACEMENT = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w';

/** Move the pieces for either side and see where the position stands in opening theory. */
export function ExplorePage() {
  const store = exploreStore;
  const state = useStore(store);
  const fen = viewedFen(state);
  const [mode, setMode] = useState<Mode>('both');
  const [mySide, setMySide] = useState<'white' | 'black'>('white');
  const [catalog, setCatalog] = useState<Catalog | null>(null);
  const bandId = useSettings((s) => s.explorerBand);
  const [hover, setHover] = useState<string | null>(null);

  useEffect(() => {
    let alive = true;
    loadCatalog()
      .then((c) => alive && setCatalog(c))
      .catch(() => undefined);
    return () => {
      alive = false;
    };
  }, []);

  const standardStart = state.startFen.startsWith(START_PLACEMENT);
  const uci = useMemo(() => state.moves.slice(0, state.ply).map((m) => m.uci), [state.moves, state.ply]);
  const exact = useMemo(
    () => (catalog && standardStart ? (catalog.byEpd.get(epdOfFen(fen)) ?? null) : null),
    [catalog, standardStart, fen],
  );
  const lastNamed = useMemo(
    () => (catalog && standardStart ? nameForMoves(catalog, uci, fen) : null),
    [catalog, standardStart, uci, fen],
  );
  const theory = theoryStatus(exact, lastNamed, state.ply);

  const replies = useReplies(fen, bandId);
  const turn: 'white' | 'black' = fen.split(' ')[1] === 'b' ? 'black' : 'white';
  const atEnd = state.ply === state.moves.length;
  const opponentTurn = mode === 'practice' && turn !== mySide;

  // The move just played (at the position being viewed): checked by the engine and compared with real games.
  const last = state.ply > 0 ? state.moves[state.ply - 1] : undefined;
  const parentFen = last ? fenAtPly(state.startFen, state.moves, state.ply - 1) : fen;
  const parentReplies = useReplies(parentFen, bandId);
  const toCheck = useMemo<MoveToCheck | null>(
    () =>
      last
        ? {
            fenBefore: parentFen,
            fenAfter: last.fenAfter,
            san: last.san,
            uci: last.uci,
            mover: last.color === 'w' ? 'white' : 'black',
          }
        : null,
    [last, parentFen],
  );
  const check = useMoveCheck(
    toCheck,
    parentReplies,
    `${getBand(bandId).label} (${getBand(bandId).range})`,
    state.ply,
  );

  const analysis = usePositionAnalysis(fen);
  const db: DatabaseState =
    replies.kind === 'loading'
      ? { state: 'loading' }
      : replies.kind === 'ready'
        ? { state: 'ok', total: replies.view.total, source: replies.view.source }
        : { state: 'unavailable' };
  const status = positionStatus(theory.kind === 'named', db);
  const popularMoves = replies.kind === 'ready' ? replies.view.moves : null;
  const popularUci = popularMoves?.[0]?.uci ?? null;
  const analysisLines = useMemo(() => (analysis.kind === 'ready' ? analysis.lines : []), [analysis]);
  const popularNeedsEval =
    analysis.kind === 'ready' && !!popularUci && !analysisLines.some((l) => l.pv[0] === popularUci);
  const popularEval = usePlayedMoveScore(fen, popularUci, popularNeedsEval);
  const rec = useMemo(
    () =>
      analysis.kind === 'ready' && !analysis.over
        ? recommend(fen, analysisLines, popularMoves, popularEval)
        : null,
    [analysis, analysisLines, popularMoves, popularEval, fen],
  );
  const quality = useReplyQuality(fen, popularMoves, analysis);
  const savePunishment = async (q: ReplyQuality) => {
    // The position after the mistake, with the punishing side to move.
    let child: string;
    try {
      const c = new Chess(fen);
      c.move({ from: q.uci.slice(0, 2), to: q.uci.slice(2, 4), promotion: q.uci[4] });
      child = c.fen();
    } catch {
      return;
    }
    const res = await analyzePosition(child, 3);
    if (!res || res.lines.length === 0) {
      toast('Stockfish could not analyze that position, so it was not saved.', 'error');
      return;
    }
    const p = buildSaved(
      child,
      recommend(child, res.lines, null, null),
      res.depth,
      exact?.name ?? lastNamed?.name ?? null,
      Date.now(),
    );
    if (p && (await savePosition(p))) toast(`Saved. In review you will punish ${q.san}.`, 'success');
    else toast('Could not save that position.', 'error');
  };
  const band = getBand(bandId);
  const [savedHere, setSavedHere] = useState<SavedPosition | null>(null);
  const hereEpd = savedEpd(fen);
  useEffect(() => {
    let alive = true;
    getSavedPosition(hereEpd).then((p) => alive && setSavedHere(p ?? null));
    return () => {
      alive = false;
    };
  }, [hereEpd]);
  const saveHere = async () => {
    if (!rec || analysis.kind !== 'ready') return;
    const p = buildSaved(fen, rec, analysis.depth, exact?.name ?? lastNamed?.name ?? null, Date.now());
    if (!p) return;
    if (await savePosition(p)) {
      setSavedHere(p);
      toast('Saved. It will come up in Drill → Saved positions.', 'success');
    } else toast('Could not save here: this browser is blocking storage.', 'error');
  };
  const unsaveHere = async () => {
    await removeSavedPosition(hereEpd);
    setSavedHere(null);
  };
  const bandLabel = `${band.label} (${band.range})`;

  const playUci = (u: string) => {
    store
      .getState()
      .makeMove(
        u.slice(0, 2) as Square,
        u.slice(2, 4) as Square,
        (u[4] as PieceSymbol | undefined) || undefined,
      );
  };

  // Practice mode: while the position is in the game database the opponent answers with a reply chosen by how often
  // real players choose it; beyond the database (or with no database) Stockfish plays the reply.
  const replyMoves = replies.kind === 'ready' ? replies.view.moves : null;
  const engineBest = analysis.kind === 'ready' ? analysis.lines[0]?.pv[0] : undefined;
  const useEngineReply =
    status.kind !== 'loading' && (status.engineOnly || !replyMoves || replyMoves.length === 0);
  useEffect(() => {
    if (!opponentTurn || !atEnd) return;
    let uci: string | undefined;
    if (useEngineReply) uci = engineBest;
    else if (replyMoves && replyMoves.length > 0)
      uci = replyMoves[pickWeighted(replyMoves, Math.random)]?.uci;
    if (!uci) return;
    const t = setTimeout(() => playUci(uci), 650);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [opponentTurn, atEnd, replyMoves, useEngineReply, engineBest, fen]);

  const shapes = useMemo<DrawShape[]>(
    () => (hover ? [{ orig: hover.slice(0, 2) as Key, dest: hover.slice(2, 4) as Key, brush: 'green' }] : []),
    [hover],
  );

  const actions = useMemo(
    () => ({
      back: () => store.getState().step(-1),
      forward: () => store.getState().step(1),
      start: () => store.getState().toStart(),
      end: () => store.getState().toEnd(),
      flip: () => store.getState().flip(),
    }),
    [store],
  );
  useBoardKeys(actions);

  const choose = (m: Mode) => {
    setMode(m);
    if (m === 'practice') store.setState({ orientation: mySide });
  };
  const chooseSide = (side: 'white' | 'black') => {
    setMySide(side);
    store.setState({ orientation: side });
  };

  const movable = mode === 'both' ? 'both' : mySide;

  const panel = (
    <>
      <div className="border-b border-line px-4 py-3">
        <div className="mb-2 flex items-center gap-2">
          <Compass size={18} className="text-accent" aria-hidden="true" />
          <h1 className="text-lg font-extrabold">Explore</h1>
        </div>
        <Segmented<Mode>
          label="Mode"
          value={mode}
          onChange={choose}
          options={[
            { value: 'practice', label: 'Practice my side' },
            { value: 'both', label: 'Explore both sides' },
          ]}
        />
        <p className="mt-2 text-xs text-muted" data-testid="mode-help">
          {mode === 'both' ? (
            <>
              <Users size={12} className="mr-1 inline" aria-hidden="true" />
              You move the pieces for White and for Black.
            </>
          ) : (
            <>
              <Swords size={12} className="mr-1 inline" aria-hidden="true" />
              You move only your pieces. The opponent&apos;s replies come from real games once the explorer is
              connected.
            </>
          )}
        </p>
        {mode === 'practice' && (
          <div className="mt-2 flex items-center gap-2 text-sm">
            <span className="text-muted">I play</span>
            <Segmented<'white' | 'black'>
              label="My side"
              value={mySide}
              onChange={chooseSide}
              options={[
                { value: 'white', label: 'White' },
                { value: 'black', label: 'Black' },
              ]}
            />
          </div>
        )}
      </div>

      <div className="thin-scroll min-h-0 flex-1 overflow-y-auto">
        <section
          className="m-3 rounded-card bg-panel-2 p-3"
          aria-label="Where this position stands"
          data-testid="theory-card"
        >
          <div className="mb-1 text-xs font-bold uppercase tracking-wide text-muted">Position</div>
          <div className="mb-2 font-semibold" data-testid="opening-name">
            {theory.kind === 'start'
              ? 'Starting position'
              : theory.kind === 'named'
                ? theory.name
                : 'No opening name for this position'}
          </div>
          <div
            className="mb-2 flex flex-wrap items-center gap-2"
            data-testid="theory-status"
            data-kind={status.kind}
          >
            {status.kind !== 'loading' && (
              <Chip tone={status.kind === 'theory' ? 'accent' : status.kind === 'unknown' ? 'muted' : 'warn'}>
                {status.title}
              </Chip>
            )}
          </div>
          {status.detail && <p className="mb-2 text-xs text-muted">{status.detail}</p>}
          <div className="flex flex-wrap items-center gap-2">
            {theory.kind === 'named' && (
              <>
                <Chip tone="accent">
                  <BookOpenCheck size={11} aria-hidden="true" /> In opening theory
                </Chip>
                <Chip>{theory.eco}</Chip>
              </>
            )}
            {theory.kind === 'beyond' && <Chip tone="warn">Past the named openings</Chip>}
            {theory.kind === 'start' && <Chip>Nothing played yet</Chip>}
          </div>
          <p className="mt-2 text-xs text-muted">
            {theory.kind === 'named'
              ? 'The catalog of named openings knows this position.'
              : theory.kind === 'beyond'
                ? theory.lastNamed
                  ? `The last named opening on the way here was ${theory.lastNamed.name}${theory.lastNamed.pliesAgo > 0 ? `, ${theory.lastNamed.pliesAgo} half-move${theory.lastNamed.pliesAgo === 1 ? '' : 's'} ago` : ''}. After that the catalog has no name for this position.`
                  : 'The catalog has no name for this position or any line leading to it.'
                : 'Make a move to begin.'}
          </p>
        </section>
        {last && toCheck && (
          <MoveCheckCard state={check} san={last.san} mover={toCheck.mover} ply={state.ply} />
        )}
        <RepliesPanel
          state={replies}
          turn={turn}
          title={
            opponentTurn
              ? `Opponent (${turn}) replies`
              : mode === 'practice'
                ? 'Your options'
                : `${turn === 'white' ? 'White' : 'Black'} to move: what players choose`
          }
          onPlay={playUci}
          onHover={setHover}
          quality={quality}
          onSavePunishment={savePunishment}
        />
        {!state.moves.length || atEnd ? (
          <RecommendCard
            analysis={analysis}
            rec={rec}
            status={status}
            mover={turn}
            bandLabel={bandLabel}
            title={
              mode === 'practice' && turn === mySide
                ? 'Your best next move'
                : `Best next move for ${turn === 'white' ? 'White' : 'Black'}`
            }
            popularUnavailable={
              replies.kind === 'unavailable'
                ? replies.message
                : replies.kind === 'ready' && replies.view.moves.length === 0
                  ? 'no games reached this position.'
                  : null
            }
            onPlay={playUci}
            onHover={setHover}
          />
        ) : null}
        {atEnd && (
          <SaveToReview
            side={turn}
            canSave={!!rec?.engine}
            saved={savedHere}
            onSave={saveHere}
            onRemove={unsaveHere}
          />
        )}
        {opponentTurn && useEngineReply && (
          <p className="mx-3 mb-3 text-xs text-muted" data-testid="practice-engine-reply">
            {status.engineOnly
              ? 'This position is beyond the game database, so the opponent plays Stockfish’s move.'
              : 'There are no real-game numbers to use right now, so the opponent plays Stockfish’s move.'}
          </p>
        )}
        <MoveList moves={state.moves} ply={state.ply} startFen={state.startFen} onSelect={state.goTo} autoScroll={false} />
      </div>

      <div className="flex items-center gap-2 border-t border-line px-3 py-2">
        <Button
          size="sm"
          variant="ghost"
          onClick={() => store.getState().reset()}
          data-testid="explore-reset"
        >
          <RotateCcw size={14} /> Reset
        </Button>
      </div>
      <ControlsBar
        canBack={state.ply > 0}
        canForward={state.ply < state.moves.length}
        onStart={actions.start}
        onBack={actions.back}
        onForward={actions.forward}
        onEnd={actions.end}
        onFlip={actions.flip}
      />
    </>
  );

  return (
    <Workspace
      board={
        <BoardColumn
          store={store}
          white={{ name: mode === 'practice' && mySide === 'white' ? 'You' : 'White' }}
          black={{ name: mode === 'practice' && mySide === 'black' ? 'You' : 'Black' }}
          hideEvalBar
          movable={movable}
          shapes={shapes}
        />
      }
      panel={panel}
    />
  );
}
