import { describe, expect, it } from 'vitest';
import type { FrequencyData } from '@/data/types';
import { parseExplorer } from '@/lib/explorer/parse';
import { pickWeighted, viewFromBundled, viewFromExplorer } from '@/lib/explore/replies';

const START = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';

describe('viewFromExplorer', () => {
  it('keeps the counts and shares exactly as the explorer gave them', () => {
    const d = parseExplorer({
      white: 8,
      draws: 1,
      black: 1,
      opening: { eco: 'B00', name: "King's Pawn Game" },
      moves: [
        { uci: 'e2e4', san: 'e4', white: 6, draws: 1, black: 1, averageRating: 1111 },
        { uci: 'd2d4', san: 'd4', white: 2, draws: 0, black: 0 },
      ],
    })!;
    const v = viewFromExplorer(d, true, 5, START);
    expect(v.source).toBe('lichess');
    expect(v.total).toBe(10);
    expect(v.movesTotal).toBe(10);
    expect(v.fromCache).toBe(true);
    expect(v.moves.map((m) => [m.san, m.games, Math.round(m.share * 100)])).toEqual([['e4', 8, 80], ['d4', 2, 20]]);
    expect(v.moves[0]!.results).toEqual({ white: 6, draws: 1, black: 1 });
  });
});

describe('viewFromExplorer legality', () => {
  it('drops moves that are not legal in the position', () => {
    const d = parseExplorer({
      white: 3,
      draws: 0,
      black: 0,
      moves: [
        { uci: 'e2e4', san: 'e4', white: 2, draws: 0, black: 0 },
        { uci: 'e7e5', san: 'e5', white: 1, draws: 0, black: 0 }, // Black's move, but it is White's turn
      ],
    })!;
    expect(viewFromExplorer(d, false, 1, START).moves.map((m) => m.san)).toEqual(['e4']);
  });
});

describe('viewFromBundled', () => {
  const data: FrequencyData = {
    generatedAt: 'x',
    source: 'test',
    ratings: [1000, 1200],
    speeds: ['blitz'],
    positions: {
      'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq -': {
        total: 1000,
        moves: [
          { san: 'e4', games: 700, share: 0.7 },
          { san: 'Zz9', games: 100, share: 0.1 }, // not a move: ignored
          { san: 'd4', games: 200, share: 0.2 },
        ],
      },
      'rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq -': { total: 10, moves: [{ san: 'e5', games: 10, share: 1 }] }, // too few games
    },
  };
  it('uses the shipped data only for positions it covers, with legal moves converted to UCI', () => {
    const v = viewFromBundled(START, data)!;
    expect(v.source).toBe('bundled');
    expect(v.moves.map((m) => [m.san, m.uci])).toEqual([['e4', 'e2e4'], ['d4', 'd2d4']]);
    expect(v.moves[0]!.results).toBeNull();
  });
  it('returns null when it has nothing trustworthy, instead of guessing', () => {
    expect(viewFromBundled('rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq e3 0 1', data)).toBeNull();
    expect(viewFromBundled('8/8/8/8/8/8/8/K6k w - - 0 1', data)).toBeNull();
    expect(viewFromBundled(START, null)).toBeNull();
  });
});

describe('pickWeighted', () => {
  const moves = [{ games: 70 }, { games: 20 }, { games: 10 }];
  it('picks by weight', () => {
    expect(pickWeighted(moves, () => 0)).toBe(0);
    expect(pickWeighted(moves, () => 0.69)).toBe(0);
    expect(pickWeighted(moves, () => 0.71)).toBe(1);
    expect(pickWeighted(moves, () => 0.95)).toBe(2);
    expect(pickWeighted(moves, () => 0.999999)).toBe(2);
  });
  it('matches the shares over many draws', () => {
    let s = 7;
    const rng = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
    const counts = [0, 0, 0];
    for (let i = 0; i < 6000; i++) counts[pickWeighted(moves, rng)]!++;
    expect(counts[0]! / 6000).toBeGreaterThan(0.66);
    expect(counts[0]! / 6000).toBeLessThan(0.74);
    expect(counts[2]! / 6000).toBeGreaterThan(0.07);
  });
  it('returns -1 when there is nothing to pick from', () => {
    expect(pickWeighted([], Math.random)).toBe(-1);
    expect(pickWeighted([{ games: 0 }], Math.random)).toBe(-1);
  });
});
