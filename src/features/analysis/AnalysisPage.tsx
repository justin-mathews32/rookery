import { Copy, RotateCcw } from 'lucide-react';
import { useMemo } from 'react';
import { useStore } from 'zustand';
import { BoardColumn } from '@/components/board/BoardColumn';
import { ControlsBar } from '@/components/board/ControlsBar';
import { MoveList } from '@/components/board/MoveList';
import { useBoardKeys } from '@/components/board/useBoardKeys';
import { Workspace } from '@/components/layout/Workspace';
import { Button } from '@/components/ui/Button';
import { Tabs } from '@/components/ui/Tabs';
import { createGameStore, viewedFen } from '@/stores/gameStore';
import { toast } from '@/stores/toastStore';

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
  const fen = viewedFen(state);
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

  const panel = (
    <>
      <Tabs
        tabs={[
          {
            id: 'moves',
            label: 'Moves',
            content: <MoveList moves={state.moves} ply={state.ply} startFen={state.startFen} onSelect={state.goTo} />,
          },
          {
            id: 'position',
            label: 'Position',
            content: (
              <div className="flex flex-col gap-4 p-4 text-sm">
                <section>
                  <h3 className="mb-1 font-bold">FEN</h3>
                  <code className="block break-all rounded-md bg-panel-2 p-2 text-xs text-muted" data-testid="fen">{fen}</code>
                  <Button size="sm" className="mt-2" onClick={() => copy(fen, 'FEN')}>
                    <Copy size={14} /> Copy FEN
                  </Button>
                </section>
                <section>
                  <h3 className="mb-1 font-bold">PGN</h3>
                  <code className="block max-h-40 overflow-auto whitespace-pre-wrap break-words rounded-md bg-panel-2 p-2 text-xs text-muted">
                    {state.moves.length ? state.exportPgn() : '—'}
                  </code>
                  <Button size="sm" className="mt-2" disabled={!state.moves.length} onClick={() => copy(state.exportPgn(), 'PGN')}>
                    <Copy size={14} /> Copy PGN
                  </Button>
                </section>
                <Button variant="ghost" size="sm" className="self-start" onClick={() => state.reset()}>
                  <RotateCcw size={14} /> Reset board
                </Button>
                <p className="text-xs text-muted">
                  Keys: ← → step through moves, ↑ ↓ jump to start or end, F flips the board. Right-click and drag to draw arrows.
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
    <Workspace
      board={<BoardColumn store={store} white={{ name: 'White' }} black={{ name: 'Black' }} />}
      panel={panel}
    />
  );
}
