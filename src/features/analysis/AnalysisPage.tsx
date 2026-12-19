import type { DrawShape } from '@lichess-org/chessground/draw';
import { Chess } from 'chess.js';
import { ClipboardCheck, Copy, RotateCcw, SlidersHorizontal, Upload } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useStore } from 'zustand';
import { importPgn } from '@/features/review/ReviewIndex';
import { BoardColumn } from '@/components/board/BoardColumn';
import { ControlsBar } from '@/components/board/ControlsBar';
import { EngineLines } from '@/components/board/EngineLines';
import { MoveInput } from '@/components/board/MoveInput';
import { MoveList } from '@/components/board/MoveList';
import { PositionEditor } from '@/components/board/PositionEditor';
import { useBoardKeys } from '@/components/board/useBoardKeys';
import { Workspace } from '@/components/layout/Workspace';
import { Button } from '@/components/ui/Button';
import { Modal } from '@/components/ui/Modal';
import { Tabs } from '@/components/ui/Tabs';
import { Toggle } from '@/components/ui/Toggle';
import { useAnalysis } from '@/engine/useAnalysis';
import { uciToMove } from '@/lib/chess/pv';
import { createGameStore, fenAtPly, viewedFen } from '@/stores/gameStore';
import { AnalysisTab } from '@/components/analysis/AnalysisTab';
import { ArrowsToggle } from '@/components/analysis/ArrowsToggle';
import { useSettings } from '@/stores/settingsStore';
import { toast } from '@/stores/toastStore';
import type { PieceSymbol, Square } from 'chess.js';

// One store for the lifetime of the app so the position survives navigating between pages.
const analysisStore = createGameStore();

async function copy(text: string, what: string) {
  try {
    await navigator.clipboard.writeText(text);
    toast(`${what} copied`, 'success');
  } catch {
    toast('Could not copy', 'error');
  }
}

export function AnalysisPage() {
  const store = analysisStore;
  const state = useStore(store);
  const settings = useSettings();
  const fen = viewedFen(state);
  const [fenInput, setFenInput] = useState('');
  const [pgnInput, setPgnInput] = useState('');
  const [editing, setEditing] = useState(false);
  const [hover, setHover] = useState<string | null>(null);
  const navigate = useNavigate();

  // "Analyze it" links from other pages arrive as /analysis?fen=…
  const [params, setParams] = useSearchParams();
  const fenParam = params.get('fen');
  useEffect(() => {
    if (!fenParam) return;
    if (!store.getState().reset(fenParam)) toast('That position could not be loaded', 'error');
    setParams({}, { replace: true });
  }, [fenParam, store, setParams]);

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

  const analysisWanted =
    settings.engineEnabled && (settings.showEvalBar || settings.showEngineLines || settings.analyzeArrows);
  const analysis = useAnalysis(fen, {
    enabled: analysisWanted,
    multiPv: settings.multiPv,
    depth: settings.analysisDepth,
  });
  const best = analysis.lines[0];

  const shapes = useMemo<DrawShape[]>(() => {
    // Engine and hint arrows start hidden in Analyze; your own arrows are drawn by the board and always work.
    if (!settings.analyzeArrows) return [];
    const out: DrawShape[] = [];
    if (best?.pv[0]) {
      const m = uciToMove(best.pv[0]);
      out.push({ orig: m.from as never, dest: m.to as never, brush: 'blue' });
    }
    if (hover)
      out.push({ orig: hover.slice(0, 2) as never, dest: hover.slice(2, 4) as never, brush: 'green' });
    return out;
  }, [best, settings.analyzeArrows, hover]);

  const lastPlayed = state.ply > 0 ? state.moves[state.ply - 1] : undefined;
  const analysisLast = useMemo(
    () =>
      lastPlayed
        ? {
            fenBefore: fenAtPly(state.startFen, state.moves, state.ply - 1),
            san: lastPlayed.san,
            uci: lastPlayed.uci,
            color: lastPlayed.color,
          }
        : null,
    [lastPlayed, state.startFen, state.moves, state.ply],
  );

  const evalResult =
    analysis.terminal?.kind === 'checkmate'
      ? analysis.terminal.winner === 'white'
        ? '1-0'
        : '0-1'
      : analysis.terminal
        ? '½-½'
        : undefined;

  const playUci = (uci: string) => {
    const m = uciToMove(uci);
    store.getState().makeMove(m.from as Square, m.to as Square, m.promotion as PieceSymbol | undefined);
  };

  const loadFen = () => {
    if (!store.getState().reset(fenInput.trim())) {
      toast('That is not a valid FEN', 'error');
      return;
    }
    toast('Position loaded', 'success');
    setFenInput('');
  };
  const loadPgn = () => {
    if (!store.getState().loadPgn(pgnInput)) {
      toast('Could not read that PGN', 'error');
      return;
    }
    toast(`Loaded ${store.getState().moves.length} moves`, 'success');
    setPgnInput('');
  };

  const panel = (
    <>
      <Tabs
        tabs={[
          {
            id: 'analysis',
            label: 'Engine',
            content: (
              <div className="flex min-h-full flex-col">
                <div className="flex items-center justify-between border-b border-line px-3 py-2">
                  <span className="text-sm font-semibold">Engine</span>
                  <div className="flex items-center gap-3">
                    <span className="flex items-center gap-1.5 text-xs text-muted">
                      Lines
                      <select
                        aria-label="Number of engine lines"
                        value={settings.multiPv}
                        onChange={(e) => settings.set('multiPv', Number(e.target.value))}
                        className="rounded border border-line bg-panel-2 px-1 py-0.5 text-ink"
                      >
                        {[1, 2, 3, 4, 5].map((n) => (
                          <option key={n}>{n}</option>
                        ))}
                      </select>
                    </span>
                    <Toggle
                      label="Engine on"
                      checked={settings.engineEnabled}
                      onChange={(v) => settings.set('engineEnabled', v)}
                    />
                  </div>
                </div>
                <div className="border-b border-line px-3 py-2">
                  <ArrowsToggle />
                </div>
                {settings.engineEnabled && settings.showEngineLines && (
                  <EngineLines
                    fen={fen}
                    lines={analysis.lines}
                    depth={analysis.depth}
                    searching={analysis.searching}
                    multiPv={settings.multiPv}
                    error={analysis.error}
                    onPlayMove={playUci}
                  />
                )}
                {analysis.terminal && (
                  <p className="px-3 py-2 text-sm font-semibold text-muted">
                    {analysis.terminal.kind === 'checkmate'
                      ? `Checkmate — ${analysis.terminal.winner} wins`
                      : 'Draw'}
                  </p>
                )}
                <MoveList
                  moves={state.moves}
                  ply={state.ply}
                  startFen={state.startFen}
                  onSelect={state.goTo}
                />
                <div className="mt-auto border-t border-line p-3">
                  <MoveInput fen={fen} onMove={(f, t, p) => store.getState().makeMove(f, t, p)} />
                </div>
              </div>
            ),
          },
          {
            id: 'insights',
            label: 'Analysis',
            content: (
              <AnalysisTab
                scroll={false}
                fen={fen}
                last={analysisLast}
                ply={state.ply}
                orientation={state.orientation}
                arrowsToggle
                onPlay={playUci}
                onHover={setHover}
              />
            ),
          },
          {
            id: 'position',
            label: 'Load / save',
            content: (
              <div className="flex flex-col gap-5 p-4 text-sm">
                <section>
                  <h3 className="mb-1 font-bold">Current FEN</h3>
                  <code
                    className="block break-all rounded-chip bg-panel-2 p-2 text-xs text-muted"
                    data-testid="fen"
                  >
                    {fen}
                  </code>
                  <Button size="sm" className="mt-2" onClick={() => copy(fen, 'FEN')}>
                    <Copy size={14} /> Copy FEN
                  </Button>
                </section>
                <section>
                  <h3 className="mb-1 font-bold">Load FEN</h3>
                  <input
                    aria-label="FEN to load"
                    value={fenInput}
                    onChange={(e) => setFenInput(e.target.value)}
                    placeholder="rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1"
                    className="w-full rounded-chip border border-line bg-panel-2 px-2 py-2 text-xs"
                  />
                  <div className="mt-2 flex gap-2">
                    <Button size="sm" disabled={!fenInput.trim()} onClick={loadFen}>
                      <Upload size={14} /> Load FEN
                    </Button>
                    <Button size="sm" onClick={() => setEditing(true)}>
                      <SlidersHorizontal size={14} /> Set up position
                    </Button>
                  </div>
                </section>
                <section>
                  <h3 className="mb-1 font-bold">PGN</h3>
                  <textarea
                    aria-label="PGN to load"
                    value={pgnInput}
                    onChange={(e) => setPgnInput(e.target.value)}
                    rows={4}
                    placeholder="Paste a PGN here, e.g. 1. e4 e5 2. Nf3 Nc6 3. Bb5"
                    className="w-full rounded-chip border border-line bg-panel-2 px-2 py-2 text-xs"
                  />
                  <div className="mt-2 flex gap-2">
                    <Button size="sm" disabled={!pgnInput.trim()} onClick={loadPgn}>
                      <Upload size={14} /> Load PGN
                    </Button>
                    <Button
                      size="sm"
                      disabled={!state.moves.length}
                      onClick={() => copy(state.exportPgn(), 'PGN')}
                    >
                      <Copy size={14} /> Copy PGN
                    </Button>
                    <Button
                      size="sm"
                      disabled={state.moves.length < 2}
                      onClick={async () => {
                        const id = await importPgn(state.exportPgn(), state.orientation);
                        if (id !== null) navigate(`/review/${id}?auto=1`);
                      }}
                    >
                      <ClipboardCheck size={14} /> Review this game
                    </Button>
                  </div>
                  {state.moves.length > 0 && (
                    <code className="mt-2 block max-h-32 overflow-auto whitespace-pre-wrap break-words rounded-chip bg-panel-2 p-2 text-xs text-muted">
                      {state.exportPgn()}
                    </code>
                  )}
                </section>
                <div>
                  <Button variant="ghost" size="sm" onClick={() => state.reset()}>
                    <RotateCcw size={14} /> Reset board
                  </Button>
                </div>
                <p className="text-xs text-muted">
                  Keys: ← → step through moves, ↑ ↓ jump to start or end, F flips the board. Right-click and
                  drag to draw arrows.
                </p>
              </div>
            ),
          },
        ]}
      />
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
    <>
      <Workspace
        board={
          <BoardColumn
            store={store}
            white={{ name: 'White' }}
            black={{ name: 'Black' }}
            shapes={shapes}
            evalCp={best && best.score.kind === 'cp' ? best.score.value : null}
            evalMate={best && best.score.kind === 'mate' ? best.score.value : null}
            evalLoading={analysis.searching}
            evalResult={evalResult}
          />
        }
        panel={panel}
      />
      <Modal open={editing} onClose={() => setEditing(false)} title="Set up position">
        {editing && (
          <PositionEditor
            initialFen={fen}
            onCancel={() => setEditing(false)}
            onApply={(f) => {
              try {
                new Chess(f);
              } catch {
                toast('Invalid position', 'error');
                return;
              }
              store.getState().reset(f);
              setEditing(false);
              toast('Position set', 'success');
            }}
          />
        )}
      </Modal>
    </>
  );
}
