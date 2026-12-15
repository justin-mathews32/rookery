import { describe, expect, it } from 'vitest';
import { scoreToWinPercent, winPercent } from '@/lib/review/winProbability';

describe('win probability', () => {
  it('is 50% at equality and symmetric', () => {
    expect(winPercent(0)).toBeCloseTo(50, 6);
    expect(winPercent(300) + winPercent(-300)).toBeCloseTo(100, 6);
  });
  it('matches the Lichess curve at known points', () => {
    expect(winPercent(100)).toBeCloseTo(59.1, 0);
    expect(winPercent(300)).toBeCloseTo(75.1, 0);
  });
  it('is monotonic', () => {
    let prev = -1;
    for (let cp = -1000; cp <= 1000; cp += 50) {
      const w = winPercent(cp);
      expect(w).toBeGreaterThan(prev);
      prev = w;
    }
  });
  it('handles mate scores', () => {
    expect(scoreToWinPercent({ kind: 'mate', value: 3 })).toBe(100);
    expect(scoreToWinPercent({ kind: 'mate', value: -2 })).toBe(0);
  });
});
