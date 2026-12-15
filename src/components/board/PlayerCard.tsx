import type { PieceSymbol } from 'chess.js';
import { Avatar } from './Avatar';
import { CapturedPieces } from './CapturedPieces';
import { Clock } from './Clock';

export interface PlayerCardProps {
  name: string;
  rating?: string | number;
  bot?: boolean;
  /** Pieces this player has captured, and their colour. */
  captured: PieceSymbol[];
  capturedColor: 'w' | 'b';
  materialDiff: number;
  clockMs?: number;
  clockActive?: boolean;
  position: 'top' | 'bottom';
}

export function PlayerCard(p: PlayerCardProps) {
  return (
    <div
      className="flex items-center gap-3 rounded-lg bg-panel px-3 py-2 shadow-card"
      data-testid={`player-${p.position}`}
    >
      <Avatar name={p.name} bot={p.bot} />
      <div className="min-w-0 flex-1">
        <div className="flex items-baseline gap-2">
          <span className="truncate text-sm font-bold">{p.name}</span>
          {p.rating != null && <span className="text-xs text-muted">({p.rating})</span>}
        </div>
        <CapturedPieces pieces={p.captured} ofColor={p.capturedColor} diff={p.materialDiff} />
      </div>
      {p.clockMs != null && <Clock ms={p.clockMs} active={p.clockActive} />}
    </div>
  );
}
