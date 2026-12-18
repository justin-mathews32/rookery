import { ChevronLeft, ChevronRight, RotateCcw, Zap } from 'lucide-react';
import { useEffect, useMemo } from 'react';
import { useStore } from 'zustand';
import { BoardColumn } from '@/components/board/BoardColumn';
import { Button } from '@/components/ui/Button';
import { Modal } from '@/components/ui/Modal';
import type { Trap } from '@/data/types';
import { createGameStore } from '@/stores/gameStore';

/** Step through a trap line one move at a time, with the bait and the result called out. */
export function TrapPlayer({ trap, open, onClose }: { trap: Trap; open: boolean; onClose: () => void }) {
  const sans = useMemo(() => trap.moves.split(' '), [trap.moves]);
  const store = useMemo(() => {
    const s = createGameStore();
    s.setState({ orientation: trap.springer });
    return s;
  }, [trap.id, trap.springer]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (open) store.getState().loadSan(sans, 0);
  }, [open, store, sans]);
  const ply = useStore(store, (s) => s.ply);

  const note =
    ply === 0
      ? 'The setup. Press Next to play through the trap.'
      : ply === trap.baitPly + 1
        ? 'This is the bait. It looks natural, but it is the mistake that springs the trap.'
        : ply === sans.length
          ? trap.explanation
          : ply > trap.baitPly
            ? 'The trap is working.'
            : 'Setting it up…';

  return (
    <Modal open={open} onClose={onClose} title={trap.name} wide>
      <div className="mx-auto max-w-[460px]">
        <BoardColumn store={store} white={{ name: 'White' }} black={{ name: 'Black' }} hideEvalBar movable="none" />
      </div>
      <p className="mt-3 rounded-control bg-panel-2 p-3 text-sm leading-relaxed" role="status" data-testid="trap-note">
        <Zap size={14} className="mr-1 inline text-warn" />
        {note}
      </p>
      <div className="mt-3 flex items-center justify-between gap-2">
        <span className="font-mono text-xs text-muted">{sans.slice(0, ply).join(' ') || '—'}</span>
        <div className="flex gap-2">
          <Button size="sm" onClick={() => store.getState().toStart()} aria-label="Restart trap">
            <RotateCcw size={14} />
          </Button>
          <Button size="sm" disabled={ply === 0} onClick={() => store.getState().step(-1)} aria-label="Previous trap move">
            <ChevronLeft size={16} />
          </Button>
          <Button size="sm" variant="primary" disabled={ply === sans.length} onClick={() => store.getState().step(1)}>
            Next <ChevronRight size={16} />
          </Button>
        </div>
      </div>
    </Modal>
  );
}
