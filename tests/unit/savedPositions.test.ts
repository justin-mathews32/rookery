import { describe, expect, it } from 'vitest';
import type { PvLine } from '@/engine/types';
import { dueQueue, queueSize } from '@/lib/drill/queue';
import { playUserMove, runGrade, startRun } from '@/lib/drill/run';
import { buildSaved, dueSaved, savedCardId, savedToTree } from '@/lib/explore/saved';
import { recommend } from '@/lib/explore/recommend';
import { newCard, review } from '@/lib/srs/scheduler';

const START = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
const BLACK_TO_MOVE = 'rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq e3 0 1';
const line = (uci: string, cp: number): PvLine => ({ multipv: 1, depth: 14, score: { kind: 'cp', value: cp }, pv: [uci] });
const NOW = new Date(2026, 5, 1).getTime();

describe('buildSaved', () => {
  const rec = recommend(
    START,
    [line('e2e4', 40), line('d2d4', 38), line('a2a3', -60)],
    [{ san: 'g4', uci: 'g2g4', games: 5, share: 0.5, results: null, averageRating: null, opening: null }],
    { kind: 'cp', value: -300 },
  );
  it('accepts the engine move and moves about as good, but not weak alternatives or a costly popular move', () => {
    const p = buildSaved(START, rec, 14, 'Start', NOW)!;
    expect(p.answers.map((a) => a.san)).toEqual(['e4', 'd4']);
    expect(p.answers[0]!.source).toBe('engine');
    expect(p.answers[0]!.why).toMatch(/Stockfish’s top choice \(\+0\.4 at depth 14\)/);
    expect(p.side).toBe('white');
    expect(p.epd).toBe('rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq -');
  });
  it('adds the popular move when it costs little', () => {
    const r = recommend(START, [line('e2e4', 40)], [{ san: 'd4', uci: 'd2d4', games: 5, share: 0.4, results: null, averageRating: null, opening: null }], { kind: 'cp', value: 35 });
    expect(buildSaved(START, r, 14, null, NOW)!.answers.map((a) => [a.san, a.source])).toEqual([['e4', 'engine'], ['d4', 'popular']]);
  });
  it('has nothing to save without an engine move', () => {
    expect(buildSaved(START, recommend(START, [], null, null), 14, null, NOW)).toBeNull();
  });
});

describe('savedToTree and the drill engine', () => {
  const saved = buildSaved(START, recommend(START, [line('e2e4', 40), line('d2d4', 38)], null, null), 14, null, NOW)!;
  it('accepts an approved move, rejects another, and grades like any line', () => {
    const tree = savedToTree(saved);
    expect(tree.children.map((c) => c.san)).toEqual(['e4', 'd4']);
    let s = startRun(tree, 'white', { oneMove: true });
    expect(s.status).toBe('user');
    s = playUserMove(s, 'a3', 'a3');
    expect(s.pending?.correct.san).toBe('e4');
    s = playUserMove(s, 'd4', 'd4'); // an approved alternative
    expect(s.status).toBe('done');
    expect(runGrade(s)).toBe(3); // one mistake first
    expect(runGrade(playUserMove(startRun(tree, 'white', { oneMove: true }), 'e4', 'e4'))).toBe(5);
  });
  it('works when Black is to move', () => {
    const p = buildSaved(BLACK_TO_MOVE, recommend(BLACK_TO_MOVE, [line('e7e5', 30)], null, null), 12, null, NOW)!;
    const tree = savedToTree(p);
    const s = startRun(tree, 'black', { oneMove: true });
    expect(s.status).toBe('user');
    expect(playUserMove(s, 'e5', 'e5').status).toBe('done');
  });
});

describe('review scheduling of saved positions', () => {
  const saved = buildSaved(START, recommend(START, [line('e2e4', 40)], null, null), 14, null, NOW)!;
  it('a new saved position is due at once, and again after its interval', () => {
    expect(dueSaved([saved], [], NOW)).toHaveLength(1);
    const card = review(newCard(savedCardId(saved.epd), 'position', 'explore', NOW), 5, NOW);
    expect(dueSaved([saved], [card], NOW)).toHaveLength(0);
    expect(dueSaved([saved], [card], card.due + 1)).toHaveLength(1);
  });
  it('is counted in the due queue', () => {
    const q = dueQueue([], [], new Map(), NOW, [saved]);
    expect(q.saved).toHaveLength(1);
    expect(queueSize(q)).toBe(1);
  });
});
