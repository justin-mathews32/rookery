import { describe, expect, it } from 'vitest';
import { mistakeLevel, repliesToJudge, topPunishable, winForMover, type ReplyQuality } from '@/lib/explore/mistakes';

const q = (san: string, share: number, drop: number): ReplyQuality => ({
  uci: san,
  san,
  share,
  drop,
  level: mistakeLevel(drop),
  punishUci: 'x',
  punishSan: 'Punish',
  punishScore: null,
});

describe('mistake levels (the same thresholds as game review)', () => {
  it('maps a win-probability drop to a level', () => {
    expect(mistakeLevel(0)).toBeNull();
    expect(mistakeLevel(4.9)).toBeNull();
    expect(mistakeLevel(5)).toBe('inaccuracy');
    expect(mistakeLevel(10)).toBe('mistake');
    expect(mistakeLevel(20)).toBe('blunder');
    expect(mistakeLevel(60)).toBe('blunder');
  });
});

describe('winForMover', () => {
  it('flips the score for Black', () => {
    expect(winForMover({ kind: 'cp', value: 0 }, 'white')).toBeCloseTo(50);
    expect(winForMover({ kind: 'cp', value: 200 }, 'white')).toBeGreaterThan(60);
    expect(winForMover({ kind: 'cp', value: 200 }, 'black')).toBeLessThan(40);
    expect(winForMover({ kind: 'mate', value: -1 }, 'white')).toBe(0);
  });
});

describe('which replies to judge and which to call punishable', () => {
  it('judges only the common ones, at most five', () => {
    const moves = [0.4, 0.2, 0.1, 0.08, 0.06, 0.05, 0.04, 0.01].map((share, i) => ({ share, i }));
    expect(repliesToJudge(moves).map((m) => m.i)).toEqual([0, 1, 2, 3, 4]);
    expect(repliesToJudge([{ share: 0.04 }])).toEqual([]);
  });
  it('picks the most common real mistake, and ignores small slips', () => {
    expect(topPunishable([q('a', 0.5, 2), q('b', 0.1, 12), q('c', 0.2, 30), q('d', 0.3, 6)])?.san).toBe('c');
    expect(topPunishable([q('a', 0.5, 2), q('d', 0.3, 6)])).toBeNull();
    expect(topPunishable([])).toBeNull();
  });
});
