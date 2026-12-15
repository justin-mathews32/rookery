import { describe, expect, it } from 'vitest';
import { createGameStore, lastMoveOf, viewedFen } from '@/stores/gameStore';

describe('gameStore', () => {
  it('plays legal moves and rejects illegal ones', () => {
    const s = createGameStore();
    expect(s.getState().makeMove('e2', 'e4')?.san).toBe('e4');
    expect(s.getState().makeMove('e2', 'e4')).toBeNull();
    expect(s.getState().ply).toBe(1);
  });

  it('steps and clamps', () => {
    const s = createGameStore();
    s.getState().makeMove('e2', 'e4');
    s.getState().makeMove('e7', 'e5');
    s.getState().step(-5);
    expect(s.getState().ply).toBe(0);
    s.getState().toEnd();
    expect(s.getState().ply).toBe(2);
    s.getState().goTo(99);
    expect(s.getState().ply).toBe(2);
  });

  it('replaying the same next move just advances; a different move replaces the tail', () => {
    const s = createGameStore();
    s.getState().makeMove('e2', 'e4');
    s.getState().makeMove('e7', 'e5');
    s.getState().goTo(1);
    s.getState().makeMove('e7', 'e5');
    expect(s.getState().moves).toHaveLength(2);
    s.getState().goTo(1);
    s.getState().makeMove('c7', 'c5');
    expect(s.getState().moves.map((m) => m.san)).toEqual(['e4', 'c5']);
  });

  it('handles promotion', () => {
    const s = createGameStore();
    expect(s.getState().reset('8/P6k/8/8/8/8/8/K7 w - - 0 1')).toBe(true);
    const m = s.getState().makeMove('a7', 'a8', 'q');
    expect(m?.san).toBe('a8=Q');
    expect(s.getState().makeMove('a7', 'a8')).toBeNull();
  });

  it('exposes fen and last move for the viewed ply', () => {
    const s = createGameStore();
    s.getState().makeMove('g1', 'f3');
    expect(lastMoveOf(s.getState())).toEqual(['g1', 'f3']);
    s.getState().toStart();
    expect(lastMoveOf(s.getState())).toBeUndefined();
    expect(viewedFen(s.getState()).startsWith('rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR')).toBe(true);
  });

  it('loads and exports PGN, and rejects garbage', () => {
    const s = createGameStore();
    expect(s.getState().loadPgn('1. e4 e5 2. Nf3 Nc6 3. Bb5 a6')).toBe(true);
    expect(s.getState().moves).toHaveLength(6);
    expect(s.getState().exportPgn()).toContain('Bb5');
    expect(s.getState().loadPgn('hello world')).toBe(false);
  });

  it('refuses invalid FEN on reset', () => {
    const s = createGameStore();
    expect(s.getState().reset('bad fen')).toBe(false);
  });
});
