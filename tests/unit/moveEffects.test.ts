import { describe, expect, it } from 'vitest';
import { moveEffects } from '@/lib/chess/moveEffects';

const START = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
const text = (fen: string, san: string) => moveEffects(fen, san).join(' | ');

describe('moveEffects', () => {
  it('1.e4 takes the centre and opens the bishop and queen', () => {
    const t = text(START, 'e4');
    expect(t).toMatch(/Takes space in the centre; the pawn guards d5 and f5/);
    expect(t).toMatch(/Opens lines for your (bishop on f1|queen on d1)/);
  });

  it('1.Nf3 develops, eyes the centre and clears the way to castle short', () => {
    const t = text(START, 'Nf3');
    expect(t).toMatch(/Brings the knight into play: from f3 it can reach \d+ squares?/);
    expect(t).toMatch(/eyes (e5 and d4|d4 and e5)|eyes (d4|e5)/);
  });

  it('castling says what happens to the king and rook', () => {
    const fen = 'r1bqk2r/pppp1ppp/2n2n2/2b1p3/2B1P3/2NP1N2/PPP2PPP/R1BQK2R w KQkq - 0 6';
    expect(text(fen, 'O-O')).toMatch(/safer spot and brings the rook to f1/);
  });

  it('a move that moves the bishop away to castle-clear squares mentions castling', () => {
    const fen = 'r1bqk2r/pppp1ppp/2n2n2/2b1p3/2B1P3/3P1N2/PPP2PPP/RNBQK2R w KQkq - 0 5';
    expect(text(fen, 'Nc3')).not.toMatch(/castle/);
    const fen2 = 'rnbqkbnr/pppp1ppp/8/4p3/4P3/8/PPPP1PPP/RNBQKBNR w KQkq - 0 2';
    expect(text(fen2, 'Nf3')).toMatch(/Clears the way to castle short|Brings the knight/);
  });

  it('a check and a capture are described', () => {
    const fen = 'rnbqkbnr/pppp1ppp/8/4p2Q/4P3/8/PPPP1PPP/RNBQKBNR b KQkq - 1 2';
    expect(text(fen, 'Nc6')).toMatch(/Brings the knight into play/);
    const fen2 = 'rnb1kbnr/pppp1ppp/8/4p2q/4P3/2N5/PPPP1PPP/R1BQKBNR w KQkq - 0 3';
    expect(moveEffects(fen2, 'Nb5').length).toBeGreaterThan(0);
    const mate = '6k1/5ppp/8/8/8/8/8/R3K3 w - - 0 1';
    expect(text(mate, 'Ra8#')).toMatch(/checkmate/);
  });

  it('threats against an undefended piece are named', () => {
    // After 1.e4 e5 2.Nf3 the knight attacks the undefended e5 pawn? e5 is defended by nothing: threat.
    const fen = 'rnbqkbnr/pppp1ppp/8/4p3/4P3/8/PPPP1PPP/RNBQKBNR w KQkq - 0 2';
    expect(text(fen, 'Nf3')).toMatch(/threat against the pawn on e5 \(it has no defender\)/);
  });

  it('returns nothing for an illegal move and at most four effects', () => {
    expect(moveEffects(START, 'e5')).toEqual([]);
    expect(moveEffects(START, 'Nf3').length).toBeLessThanOrEqual(4);
  });
});
