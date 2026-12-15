import type { PieceSymbol, Square } from 'chess.js';
import { pieceUrl, type PieceSetId } from '@/lib/themes';

const CHOICES: { piece: PieceSymbol; name: string }[] = [
  { piece: 'q', name: 'Queen' },
  { piece: 'n', name: 'Knight' },
  { piece: 'r', name: 'Rook' },
  { piece: 'b', name: 'Bishop' },
];

export function PromotionPicker({
  to,
  orientation,
  color,
  pieceSet,
  onPick,
  onCancel,
}: {
  to: Square;
  orientation: 'white' | 'black';
  color: 'w' | 'b';
  pieceSet: PieceSetId;
  onPick: (p: PieceSymbol) => void;
  onCancel: () => void;
}) {
  const file = to.charCodeAt(0) - 97;
  const col = orientation === 'white' ? file : 7 - file;
  const atTop = (to.endsWith('8') && orientation === 'white') || (to.endsWith('1') && orientation === 'black');
  return (
    <div className="absolute inset-0 z-20 bg-black/40" onMouseDown={onCancel} role="presentation">
      <div
        role="dialog"
        aria-label="Choose promotion piece"
        className={`absolute flex w-[12.5%] flex-col overflow-hidden rounded-md bg-white shadow-card ${atTop ? 'top-0' : 'bottom-0 flex-col-reverse'}`}
        style={{ left: `${col * 12.5}%` }}
        onMouseDown={(e) => e.stopPropagation()}
      >
        {CHOICES.map((c) => (
          <button
            key={c.piece}
            aria-label={`Promote to ${c.name}`}
            onClick={() => onPick(c.piece)}
            className="aspect-square w-full bg-[#f0f0e8] bg-contain bg-center bg-no-repeat transition hover:bg-accent/50"
            style={{ backgroundImage: `url(${pieceUrl(pieceSet, color + c.piece.toUpperCase())})` }}
          />
        ))}
      </div>
    </div>
  );
}
