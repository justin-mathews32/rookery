import { describe, expect, it } from 'vitest';
import { capturedPieces, materialDiff, materialFromFen } from '@/lib/chess/material';
import { START_FEN, replaySan } from '@/lib/chess/moves';

describe('material', () => {
  it('is equal at the start', () => {
    expect(materialFromFen(START_FEN)).toEqual({ white: 39, black: 39 });
    expect(materialDiff(START_FEN)).toBe(0);
  });

  it('counts a pawn up', () => {
    const rec = replaySan(['e4', 'd5', 'exd5'])!;
    expect(materialDiff(rec[2]!.fenAfter)).toBe(1);
  });

  it('lists captured pieces, biggest first, respecting ply', () => {
    const rec = replaySan(['e4', 'd5', 'exd5', 'Qxd5', 'Nc3', 'Qxg2'])!;
    const caps = capturedPieces(rec, 6);
    expect(caps.w).toEqual(['p']); // white captured one pawn (d5)
    expect(caps.b).toEqual(['p', 'p']); // black captured e-pawn on d5 and g2
    expect(capturedPieces(rec, 2)).toEqual({ w: [], b: [] });
  });
});
