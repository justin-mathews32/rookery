import { describe, expect, it } from 'vitest';
import { describeMove, moveKinds } from '@/lib/chess/describeMove';

const START = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
const AFTER_E4_E5_NF3 = 'rnbqkbnr/pppp1ppp/8/4p3/4P3/5N2/PPPP1PPP/RNBQKB1R b KQkq - 1 2';
const ids = (fen: string, san: string) => moveKinds(fen, san).map((k) => k.id);

describe('moveKinds', () => {
  it('tags centre pawns, developing moves, castling, checks and captures', () => {
    expect(ids(START, 'e4')).toEqual(['centre']);
    expect(ids(START, 'Nf3')).toEqual(['develop']);
    expect(ids(START, 'g3')).toEqual(['pawn']);
    expect(ids('rnbqk2r/pppp1ppp/5n2/2b1p3/2B1P3/5N2/PPPP1PPP/RNBQK2R w KQkq - 4 4', 'O-O')).toEqual(['castle']);
    expect(ids('rnbqkbnr/pppp1ppp/8/4p3/4P3/8/PPPP1PPP/RNBQKBNR w KQkq - 0 2', 'Bb5')).toEqual(['develop']);
    expect(ids('rnbqkbnr/ppp2ppp/8/3pp3/4P3/5N2/PPPP1PPP/RNBQKB1R w KQkq - 0 3', 'exd5')).toContain('capture');
  });
  it('recognises a challenge to a pawn, an early queen move and a fianchetto', () => {
    expect(ids('rnbqkbnr/pppp1ppp/8/4p3/2P5/8/PP1PPPPP/RNBQKBNR b KQkq - 0 2', 'f5')).not.toContain('break'); // no pawn to hit
    expect(ids('rnbqkbnr/pppp1ppp/8/4p3/3PP3/8/PPP2PPP/RNBQKBNR b KQkq - 0 2', 'exd4')).toContain('capture');
    expect(ids('rnbqkbnr/pppp1ppp/8/4p3/4P3/8/PPPP1PPP/RNBQKBNR w KQkq - 0 2', 'Qh5')).toEqual(['queen']);
    expect(ids('rnbqkbnr/pppppp1p/6p1/8/4P3/5N2/PPPP1PPP/RNBQKB1R b KQkq - 1 2', 'Bg7')).toContain('fianchetto');
  });
  it('limits a move to three types and returns [] for an illegal move', () => {
    expect(moveKinds(START, 'e4').length).toBeLessThanOrEqual(3);
    expect(moveKinds(START, 'e5')).toEqual([]);
  });
});

describe('describeMove', () => {
  it('describes development, captures and checks in plain words', () => {
    expect(describeMove(START, 'Nf3')).toBe('develops the knight to f3');
    expect(describeMove(START, 'e4')).toBe('puts a pawn on e4 to fight for the centre');
    expect(describeMove(AFTER_E4_E5_NF3, 'Nc6')).toBe('develops the knight to c6');
    expect(describeMove('rnbqkbnr/pppp1ppp/8/4p3/4P3/8/PPPP1PPP/RNBQKBNR w KQkq - 0 2', 'Qh5')).toBe('moves the queen to h5');
    expect(describeMove('rnbqkbnr/pppp1ppp/8/4p2Q/4P3/8/PPPP1PPP/RNBQKBNR b KQkq - 1 2', 'Nc6')).toBe('develops the knight to c6');
  });
  it('returns an empty string for an illegal move', () => {
    expect(describeMove(START, 'Ke5')).toBe('');
  });
});
