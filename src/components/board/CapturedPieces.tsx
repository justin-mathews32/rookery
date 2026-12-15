import type { PieceSymbol } from 'chess.js';
import { pieceUrl, type PieceSetId } from '@/lib/themes';
import { useSettings } from '@/stores/settingsStore';

/** `pieces` are the pieces this player has captured; `ofColor` is the colour those pieces are. */
export function CapturedPieces({ pieces, ofColor, diff }: { pieces: PieceSymbol[]; ofColor: 'w' | 'b'; diff: number }) {
  const set = useSettings((s) => s.pieceSet) as PieceSetId;
  return (
    <div className="flex h-5 items-center gap-1" aria-label="Captured pieces">
      <div className="flex items-center">
        {pieces.map((p, i) => {
          const prev = pieces[i - 1];
          return (
            <img
              key={i}
              src={pieceUrl(set, ofColor + p.toUpperCase())}
              alt=""
              className={`h-[18px] w-[18px] ${prev === p ? '-ml-[11px]' : i > 0 ? 'ml-0.5' : ''}`}
            />
          );
        })}
      </div>
      {diff > 0 && <span className="text-xs font-semibold text-muted">+{diff}</span>}
    </div>
  );
}
