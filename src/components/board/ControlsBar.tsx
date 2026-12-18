import { ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight, RefreshCw, Settings } from 'lucide-react';
import { Link } from 'react-router-dom';

export interface ControlsBarProps {
  canBack: boolean;
  canForward: boolean;
  onStart: () => void;
  onBack: () => void;
  onForward: () => void;
  onEnd: () => void;
  onFlip: () => void;
}

function IconBtn({ label, onClick, disabled, children }: { label: string; onClick: () => void; disabled?: boolean; children: React.ReactNode }) {
  return (
    <button
      aria-label={label}
      title={label}
      onClick={onClick}
      disabled={disabled}
      className="flex h-10 flex-1 items-center justify-center rounded-control text-muted transition hover:bg-raise hover:text-ink disabled:opacity-35 disabled:hover:bg-transparent disabled:hover:text-muted"
    >
      {children}
    </button>
  );
}

export function ControlsBar(p: ControlsBarProps) {
  return (
    <div className="flex items-center gap-1 border-t border-line bg-panel-2 px-2 py-2" role="toolbar" aria-label="Board controls">
      <IconBtn label="Go to start" onClick={p.onStart} disabled={!p.canBack}>
        <ChevronsLeft size={22} />
      </IconBtn>
      <IconBtn label="Previous move" onClick={p.onBack} disabled={!p.canBack}>
        <ChevronLeft size={22} />
      </IconBtn>
      <IconBtn label="Next move" onClick={p.onForward} disabled={!p.canForward}>
        <ChevronRight size={22} />
      </IconBtn>
      <IconBtn label="Go to end" onClick={p.onEnd} disabled={!p.canForward}>
        <ChevronsRight size={22} />
      </IconBtn>
      <span className="mx-1 h-6 w-px bg-line" />
      <IconBtn label="Flip board (F)" onClick={p.onFlip}>
        <RefreshCw size={18} />
      </IconBtn>
      <Link
        to="/settings"
        aria-label="Settings"
        title="Settings"
        className="flex h-10 flex-1 items-center justify-center rounded-control text-muted transition hover:bg-raise hover:text-ink"
      >
        <Settings size={18} />
      </Link>
    </div>
  );
}
