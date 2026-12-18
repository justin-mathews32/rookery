import type { DrawShape } from '@lichess-org/chessground/draw';
import type { Key } from '@lichess-org/chessground/types';
import { Chess, type PieceSymbol, type Square } from 'chess.js';
import { BookOpen, Flag, Handshake, Lightbulb, RefreshCw, Undo2, X } from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useStore } from 'zustand';
import { playSound } from '@/audio/sounds';
import { BoardColumn } from '@/components/board/BoardColumn';
import { MoveInput } from '@/components/board/MoveInput';
import { MoveList } from '@/components/board/MoveList';
import { Workspace } from '@/components/layout/Workspace';
import { Button } from '@/components/ui/Button';
import { Modal } from '@/components/ui/Modal';
import { Toggle } from '@/components/ui/Toggle';
import type { Repertoire } from '@/data/library';
import { recordActivity } from '@/db/progressRepo';
import { saveGame } from '@/db/gamesRepo';
import { cancelBotSearch, pickBotMove } from '@/engine/botPlayer';
import { botAcceptsDraw, getBotLevel } from '@/engine/bots';
import { getAnalysisEngine } from '@/engine/EngineService';
import { useAnalysis } from '@/engine/useAnalysis';
import { sanToSquares } from '@/lib/drill/run';
import { toPgn } from '@/lib/chess/moves';
import {
  addIncrement, describeOutcome, getTimeControl, outcomeOf, tickClocks, timeoutOutcome, type Clocks, type Outcome,
} from '@/lib/play/game';
import { mainLinePath, nodeAtPath, pickWeighted, seededRng } from '@/lib/repertoire/tree';
import { createGameStore, viewedFen } from '@/stores/gameStore';
import { useSettings } from '@/stores/settingsStore';
import { toast } from '@/stores/toastStore';
import type { PlayConfig } from './PlaySetup';

interface Notice {
  kind: 'left' | 'end';
  text: string;
}

export function PlayGame({
  config, rep, onNew, onRematch,
}: { config: PlayConfig; rep: Repertoire; onNew: () => void; onRematch: () => void }) {
  const settings = useSettings();
  const level = getBotLevel(config.botLevel);
  const tc = getTimeControl(config.timeControl);
  const timed = tc.baseMs !== null;
  const opening = config.openingId ? rep.openings.find((o) => o.id === config.openingId) ?? null : null;
  const userSide = config.userSide;
  const botSide = userSide === 'white' ? 'black' : 'white';

  const [store] = useState(() => {
    const s = createGameStore();
    s.setState({ orientation: userSide });
    if (opening && config.bookMode === 'from-end') s.getState().loadSan(mainLinePath(opening.tree));
    return s;
  });
  const [startPly] = useState(() => store.getState().moves.length);
  const [rng] = useState(() => seededRng(Date.now() & 0xffffffff));
  const [startedAt] = useState(() => Date.now());

  const [clocks, setClocks] = useState<Clocks>({ white: tc.baseMs ?? 0, black: tc.baseMs ?? 0 });
  const clocksRef = useRef(clocks);
  const lastTick = useRef(0);
  const [outcome, setOutcome] = useState<Outcome | null>(null);
  const outcomeRef = useRef<Outcome | null>(null);
  const [gameId, setGameId] = useState<number | null>(null);
  const [hintsUsed, setHintsUsed] = useState(0);
  const [hint, setHint] = useState<{ uci: string; at: number } | null>(null);
  const [notice, setNotice] = useState<Notice | null>(null);
  const [showEval, setShowEval] = useState(false);
  const [confirmResign, setConfirmResign] = useState(false);
  const deviated = useRef(false);
  const endNoticed = useRef(false);
  useEffect(() => {
    void playSound('gameStart');
  }, []);

  const game = useStore(store);
  const fen = viewedFen(game);
  const turnSide: 'white' | 'black' = fen.split(' ')[1] === 'b' ? 'black' : 'white';

  const finish = useCallback(
    (o: Outcome) => {
      if (outcomeRef.current) return;
      outcomeRef.current = o;
      setOutcome(o);
      cancelBotSearch();
      void playSound('gameEnd');
      const st = store.getState();
      void saveGame({
        pgn: toPgn(st.startFen, st.moves, {
          Event: 'Rookery practice game',
          Date: new Date().toISOString().slice(0, 10).replace(/-/g, '.'),
          White: userSide === 'white' ? 'You' : level.name,
          Black: userSide === 'black' ? 'You' : level.name,
          Result: o.result,
          ...(opening ? { Opening: opening.name } : {}),
        }),
        startFen: st.startFen,
        result: o.result,
        reason: o.reason,
        userSide,
        botLevel: level.id,
        openingId: opening?.id ?? null,
        timeControl: tc.id,
        startedAt,
        finishedAt: Date.now(),
        plies: st.moves.length,
        hintsUsed,
      }).then((id) => setGameId(id));
      void recordActivity('games');
    },
    [store, userSide, level, opening, tc.id, startedAt, hintsUsed],
  );

  /** Called after every move, by either side. */
  const afterMove = useCallback(() => {
    const st = store.getState();
    const last = st.moves[st.moves.length - 1];
    if (!last || outcomeRef.current) return;
    const mover = last.color === 'w' ? 'white' : 'black';
    if (timed) {
      clocksRef.current = addIncrement(clocksRef.current, mover, tc.incrementMs);
      setClocks(clocksRef.current);
      lastTick.current = performance.now();
    }
    // opening book tracking
    if (opening) {
      const sans = st.moves.map((m) => m.san);
      const node = nodeAtPath(opening.tree, sans);
      if (!node && !deviated.current) {
        deviated.current = true;
        const parent = nodeAtPath(opening.tree, sans.slice(0, -1));
        const bookNodes = parent?.children.filter((c) => !c.avoid) ?? [];
        const book = bookNodes.map((c) => c.san);
        const why = bookNodes[0] ? ` ${bookNodes[0].san}: ${bookNodes[0].comment}` : '';
        setNotice({
          kind: 'left',
          text:
            mover === userSide
              ? `You left the ${opening.name} book. ${book.length ? `The book move was ${book.join(' or ')}.${why}` : ''} You are on your own now.`
              : `The bot left the ${opening.name} line. You are on your own now.`,
        });
      } else if (node && node.children.length === 0 && !endNoticed.current && config.bookMode === 'follow') {
        endNoticed.current = true;
        setNotice({ kind: 'end', text: `You reached the end of the ${opening.name} line. From here it is a normal game.` });
      }
    }
    const o = outcomeOf(new Chess(viewedFen(st)));
    if (o) finish(o);
  }, [store, timed, tc.incrementMs, opening, userSide, config.bookMode, finish]);

  // Latest callbacks, kept in refs so effects do not restart when they change.
  const afterMoveRef = useRef(afterMove);
  const finishRef = useRef(finish);
  useEffect(() => {
    afterMoveRef.current = afterMove;
    finishRef.current = finish;
  });

  // The bot moves when it is its turn.
  useEffect(() => {
    if (outcome) return;
    const st = store.getState();
    const f = viewedFen(st);
    const side = f.split(' ')[1] === 'b' ? 'black' : 'white';
    if (side !== botSide) return;
    if (outcomeOf(new Chess(f))) return;
    let live = true;
    void (async () => {
      const began = performance.now();
      let move: { from: string; to: string; promotion?: string } | null = null;
      if (opening && config.bookMode === 'follow' && !deviated.current) {
        const node = nodeAtPath(opening.tree, st.moves.map((m) => m.san));
        if (node && node.children.length > 0) {
          const pick = pickWeighted(node.children, rng);
          if (pick) move = sanToSquares(f, pick.san);
        }
      }
      if (!move) {
        const uci = await pickBotMove(f, level, timed ? clocksRef.current[botSide] : null, rng);
        if (!uci) return;
        move = { from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] };
      }
      const pause = timed ? 200 : 550 + rng() * 450;
      const wait = Math.max(0, pause - (performance.now() - began));
      if (wait > 0) await new Promise((r) => setTimeout(r, wait));
      if (!live) return;
      store.getState().makeMove(move.from as Square, move.to as Square, move.promotion as PieceSymbol | undefined);
      afterMoveRef.current();
    })();
    return () => {
      live = false;
      cancelBotSearch();
    };
  }, [game.moves.length, outcome, botSide, store, opening, config.bookMode, level, rng, timed]);

  // The clock runs for the side to move once the game has started.
  useEffect(() => {
    if (!timed || outcome || game.moves.length === 0) return;
    lastTick.current = performance.now();
    const id = setInterval(() => {
      const now = performance.now();
      const dt = now - lastTick.current;
      lastTick.current = now;
      const side = (viewedFen(store.getState()).split(' ')[1] === 'b' ? 'black' : 'white') as 'white' | 'black';
      const r = tickClocks(clocksRef.current, side, dt);
      clocksRef.current = r.clocks;
      setClocks(r.clocks);
      if (r.flagged) finishRef.current(timeoutOutcome(new Chess(viewedFen(store.getState())), r.flagged));
    }, 100);
    return () => clearInterval(id);
  }, [timed, outcome, game.moves.length, store]);

  const intercept = useCallback(
    (_from: Square, _to: Square) => {
      if (outcomeRef.current) return false;
      const f = viewedFen(store.getState());
      return (f.split(' ')[1] === 'b' ? 'black' : 'white') === userSide;
    },
    [store, userSide],
  );

  const takeBack = () => {
    if (outcome) return;
    const st = store.getState();
    const n = st.moves.length;
    let target = turnSide === userSide ? n - 2 : n - 1;
    if (target < startPly) target = startPly;
    if (target >= n) return;
    cancelBotSearch();
    st.truncate(target);
    setHint(null);
    if (opening) {
      deviated.current = !nodeAtPath(opening.tree, st.moves.slice(0, target).map((m) => m.san)) && target > 0;
      setNotice(null);
    }
  };

  const askHint = async () => {
    if (outcome || turnSide !== userSide) return;
    const at = store.getState().moves.length;
    setHintsUsed((h) => h + 1);
    const res = await getAnalysisEngine().search({ fen, multiPv: 1, limit: { depth: 14 } });
    if (!res.canceled && res.bestMove) setHint({ uci: res.bestMove, at });
  };

  const offerDraw = async () => {
    if (outcome || turnSide !== userSide) return;
    const res = await getAnalysisEngine().search({ fen, multiPv: 1, limit: { movetimeMs: 250 } });
    const white = res.lines[0]?.score;
    const cp = white ? (white.kind === 'mate' ? (white.value > 0 ? 1000 : -1000) : white.value) : 0;
    const botCp = botSide === 'white' ? cp : -cp;
    if (botAcceptsDraw(botCp, game.moves.length, level)) finish({ result: '1/2-1/2', reason: 'agreement' });
    else toast(`${level.name} declined the draw offer`);
  };

  const resign = () => {
    setConfirmResign(false);
    finish({ result: userSide === 'white' ? '0-1' : '1-0', reason: 'resignation' });
  };

  const analysis = useAnalysis(fen, { enabled: showEval, multiPv: 1, depth: settings.analysisDepth });
  const best = analysis.lines[0];

  const shapes = useMemo<DrawShape[]>(() => {
    if (!hint || hint.at !== game.moves.length) return [];
    return [{ orig: hint.uci.slice(0, 2) as Key, dest: hint.uci.slice(2, 4) as Key, brush: 'green' }];
  }, [hint, game.moves.length]);

  const botName = `${level.name} (≈${level.approxElo >= 3000 ? 'max' : level.approxElo})`;
  const white = { name: userSide === 'white' ? 'You' : botName, bot: userSide !== 'white', clockMs: timed ? clocks.white : undefined, clockActive: !outcome && turnSide === 'white' && game.moves.length > 0 };
  const black = { name: userSide === 'black' ? 'You' : botName, bot: userSide !== 'black', clockMs: timed ? clocks.black : undefined, clockActive: !outcome && turnSide === 'black' && game.moves.length > 0 };

  const result = outcome ? describeOutcome(outcome, userSide) : null;
  const yourTurn = !outcome && turnSide === userSide;

  const panel = (
    <>
      <div className="border-b border-line px-4 py-3">
        <h1 className="text-lg font-extrabold">Playing {botName}</h1>
        <div className="text-xs text-muted" data-testid="play-status">
          {outcome ? 'Game over' : yourTurn ? 'Your move' : `${level.name} is thinking…`}
          {opening ? ` · ${opening.name}` : ''} · {tc.id === 'none' ? 'no clock' : tc.label}
        </div>
      </div>
      <div className="thin-scroll min-h-0 flex-1 overflow-y-auto p-3">
        <div className="mb-3 grid grid-cols-2 gap-2">
          <Button size="sm" onClick={askHint} disabled={!yourTurn}>
            <Lightbulb size={14} /> Hint {hintsUsed > 0 && <span className="text-muted">({hintsUsed})</span>}
          </Button>
          <Button size="sm" onClick={takeBack} disabled={!!outcome || game.moves.length <= startPly}>
            <Undo2 size={14} /> Take back
          </Button>
          <Button size="sm" onClick={offerDraw} disabled={!yourTurn}>
            <Handshake size={14} /> Offer draw
          </Button>
          <Button size="sm" variant="danger" onClick={() => setConfirmResign(true)} disabled={!!outcome}>
            <Flag size={14} /> Resign
          </Button>
        </div>
        <label className="mb-3 flex items-center justify-between rounded-control bg-panel-2 px-3 py-2 text-sm">
          Evaluation bar
          <Toggle label="Show evaluation in this game" checked={showEval} onChange={setShowEval} />
        </label>
        <div className="rounded-card bg-panel-2">
          <MoveList moves={game.moves} ply={game.ply} startFen={game.startFen} onSelect={() => undefined} readOnly />
        </div>
        <div className="mt-3">
          <MoveInput
            fen={fen}
            disabled={!yourTurn}
            onMove={(f, t, p) => {
              if (!yourTurn) return;
              store.getState().makeMove(f, t, p);
              afterMoveRef.current();
            }}
          />
        </div>
        <div className="sr-only" aria-live="polite" data-testid="move-announcer">
          {game.moves.length > 0 ? `${game.moves[game.moves.length - 1]!.color === 'w' ? 'White' : 'Black'} played ${game.moves[game.moves.length - 1]!.san}` : ''}
        </div>
      </div>
      <div className="flex items-center gap-1 border-t border-line bg-panel-2 px-2 py-2">
        <button
          aria-label="Flip board (F)"
          onClick={() => store.getState().flip()}
          className="flex h-10 flex-1 items-center justify-center gap-2 rounded-control text-sm text-muted hover:bg-raise hover:text-ink"
        >
          <RefreshCw size={16} /> Flip
        </button>
        <button onClick={onNew} className="flex h-10 flex-1 items-center justify-center rounded-control text-sm text-muted hover:bg-raise hover:text-ink">
          New game
        </button>
      </div>
    </>
  );

  return (
    <>
      <Workspace
        board={
          <BoardColumn
            store={store}
            white={white}
            black={black}
            movable={outcome ? 'none' : userSide}
            intercept={intercept}
            onUserMove={() => afterMoveRef.current()}
            premove={timed && !outcome}
            shapes={shapes}
            hideEvalBar={!showEval}
            evalCp={best && best.score.kind === 'cp' ? best.score.value : null}
            evalMate={best && best.score.kind === 'mate' ? best.score.value : null}
            evalLoading={analysis.searching}
            below={
              notice && (
                <div
                  role="status"
                  data-testid="book-notice"
                  className={`flex items-start gap-2 rounded-control px-3 py-2 text-sm ${notice.kind === 'left' ? 'bg-warn/15 text-warn' : 'bg-accent/15 text-accent'}`}
                >
                  <BookOpen size={16} className="mt-0.5 shrink-0" />
                  <span className="flex-1">{notice.text}</span>
                  <button aria-label="Dismiss" onClick={() => setNotice(null)} className="shrink-0 opacity-70 hover:opacity-100">
                    <X size={14} />
                  </button>
                </div>
              )
            }
          />
        }
        panel={panel}
      />

      <Modal open={confirmResign} onClose={() => setConfirmResign(false)} title="Resign this game?">
        <p className="mb-4 text-sm text-muted">The game will count as a loss.</p>
        <div className="flex justify-end gap-2">
          <Button variant="ghost" onClick={() => setConfirmResign(false)}>
            Keep playing
          </Button>
          <Button variant="danger" onClick={resign}>
            Resign
          </Button>
        </div>
      </Modal>

      <Modal open={!!outcome} onClose={() => undefined} title="Game over">
        {result && (
          <div data-testid="result-modal">
            <p className={`mb-1 text-2xl font-extrabold ${result.won === true ? 'text-accent' : result.won === false ? 'text-danger-text' : ''}`}>
              {result.headline}
            </p>
            <p className="mb-5 text-sm text-muted">
              {outcome?.result} · {game.moves.length} moves vs {botName}
            </p>
            <div className="grid gap-2">
              {gameId !== null ? (
                <Link
                  to={`/review/${gameId}?auto=1`}
                  className="inline-flex h-12 items-center justify-center rounded-control bg-accent px-6 font-bold text-accent-ink shadow-btn hover:bg-accent-hover"
                >
                  Review game
                </Link>
              ) : (
                <Button variant="primary" size="lg" disabled>
                  Saving…
                </Button>
              )}
              <Button onClick={onRematch}>Rematch</Button>
              <Button variant="ghost" onClick={onNew}>
                New game
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </>
  );
}
