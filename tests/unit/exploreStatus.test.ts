import { describe, expect, it } from 'vitest';
import type { PvLine } from '@/engine/types';
import { recommend } from '@/lib/explore/recommend';
import type { ReplyMove } from '@/lib/explore/replies';
import { MIN_THEORY_GAMES, positionStatus } from '@/lib/explore/status';

const START = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
const line = (uci: string, cp: number, more: string[] = []): PvLine => ({ multipv: 1, depth: 14, score: { kind: 'cp', value: cp }, pv: [uci, ...more] });
const reply = (san: string, uci: string, share: number, games: number): ReplyMove => ({ san, uci, games, share, results: null, averageRating: null, opening: null });

describe('positionStatus', () => {
  it('well-covered positions are in theory; thin or empty ones hand over to the engine', () => {
    expect(positionStatus(false, { state: 'ok', total: MIN_THEORY_GAMES, source: 'lichess' })).toMatchObject({ kind: 'theory', engineOnly: false });
    const thin = positionStatus(false, { state: 'ok', total: 7, source: 'lichess' });
    expect(thin).toMatchObject({ kind: 'thin', engineOnly: true });
    expect(thin.detail).toContain('Only 7 games');
    expect(positionStatus(true, { state: 'ok', total: 0, source: 'lichess' })).toMatchObject({ kind: 'out', engineOnly: true });
  });
  it('does not claim to know when the database cannot be reached', () => {
    expect(positionStatus(false, { state: 'unavailable' })).toMatchObject({ kind: 'unknown', engineOnly: false });
    expect(positionStatus(true, { state: 'unavailable' })).toMatchObject({ kind: 'theory', engineOnly: false });
    expect(positionStatus(false, { state: 'loading' }).kind).toBe('loading');
  });
});

describe('recommend', () => {
  it('shows the engine choice and the popular move side by side, with what the popular move costs', () => {
    const lines = [line('d2d4', 30, ['d7d5']), line('g1f3', 25), line('e2e4', 20)];
    const r = recommend(START, lines, [reply('e4', 'e2e4', 0.6, 600), reply('d4', 'd2d4', 0.4, 400)], null);
    expect(r.engine?.san).toBe('d4');
    expect(r.popular?.san).toBe('e4');
    expect(r.sameMove).toBe(false);
    expect(r.popularCost).toBeGreaterThan(0);
    expect(r.popularCost).toBeLessThan(2); // 0.3 vs 0.2 pawns is a tiny difference
    expect(r.alternatives.map((a) => a.san)).toEqual(['Nf3', 'e4']);
    expect(r.engine!.line).toEqual(['d4', 'd5']);
    expect(r.engine!.effects.length).toBeGreaterThan(0);
  });
  it('says when they agree', () => {
    const r = recommend(START, [line('e2e4', 30)], [reply('e4', 'e2e4', 0.6, 600)], null);
    expect(r.sameMove).toBe(true);
    expect(r.popularCost).toBe(0);
  });
  it('uses a separate evaluation for a popular move the engine did not list, and never invents one', () => {
    const lines = [line('d2d4', 30)];
    const withEval = recommend(START, lines, [reply('a3', 'a2a3', 0.5, 50)], { kind: 'cp', value: -20 });
    expect(withEval.popular?.score).toEqual({ kind: 'cp', value: -20 });
    expect(withEval.popularCost).toBeGreaterThan(2);
    const noEval = recommend(START, lines, [reply('a3', 'a2a3', 0.5, 50)], null);
    expect(noEval.popular?.score).toBeNull();
    expect(noEval.popularCost).toBeNull();
  });
  it('works for Black (scores are White-POV)', () => {
    const fen = 'rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq e3 0 1';
    const r = recommend(fen, [line('e7e5', 30), line('c7c5', 50)], null, null);
    expect(r.engine?.san).toBe('e5');
    expect(r.engine!.win!).toBeGreaterThan(r.alternatives[0]!.win!); // for Black, +0.3 beats +0.5
    expect(r.popular).toBeNull();
  });
  it('has nothing to recommend without engine lines', () => {
    expect(recommend(START, [], null, null).engine).toBeNull();
  });
});
