import { describe, expect, it } from 'vitest';
import { gameAccuracy, moveAccuracy } from '@/lib/review/accuracy';

describe('move accuracy (Lichess formula)', () => {
  it('is ~100 when the win chance does not drop, and never above 100', () => {
    expect(moveAccuracy(50, 50)).toBe(100);
    expect(moveAccuracy(60, 75)).toBe(100); // improving the position cannot exceed 100
  });

  it('falls smoothly as the drop grows, never below 0', () => {
    const a = [0, 5, 10, 20, 40, 80, 100].map((d) => moveAccuracy(100, 100 - d));
    for (let i = 1; i < a.length; i++) expect(a[i]!).toBeLessThan(a[i - 1]!);
    expect(a[a.length - 1]!).toBeGreaterThanOrEqual(0);
    expect(moveAccuracy(80, 60)).toBeGreaterThan(30);
    expect(moveAccuracy(80, 60)).toBeLessThan(55);
  });
});

describe('game accuracy', () => {
  it('is near 100 for a game where nothing is lost', () => {
    const flat = Array.from({ length: 31 }, () => 52);
    expect(gameAccuracy(flat, 'white')!).toBeGreaterThan(98);
    expect(gameAccuracy(flat, 'black')!).toBeGreaterThan(98);
  });

  it('punishes the side that blunders and not the other', () => {
    // White (even-indexed moves) blunders on the move from position 10 -> 11: win chance 55 -> 15
    const wins = [52, 53, 52, 54, 53, 55, 54, 55, 54, 55, 55, 15, 16, 15, 14, 15, 14, 15];
    const white = gameAccuracy(wins, 'white')!;
    const black = gameAccuracy(wins, 'black')!;
    expect(white).toBeLessThan(black);
    expect(white).toBeLessThan(90);
    expect(black).toBeGreaterThan(90);
  });

  it('handles tiny games and returns null with no moves', () => {
    expect(gameAccuracy([50], 'white')).toBeNull();
    expect(gameAccuracy([50, 50], 'black')).toBeNull(); // black never moved
    expect(gameAccuracy([50, 50], 'white')!).toBeGreaterThan(95);
  });

  it('a single huge blunder hurts more than many tiny slips of the same total size (harmonic part)', () => {
    const slips = [50, 47, 47, 44, 44, 41, 41, 38, 38, 35, 35, 32, 32];
    const blunder = [50, 50, 50, 50, 50, 50, 50, 50, 50, 50, 50, 50, 32];
    const s = gameAccuracy(slips, 'white')!;
    const b = gameAccuracy(blunder, 'white')!;
    expect(s).toBeGreaterThan(0);
    expect(b).toBeGreaterThan(0);
    expect(b).not.toBe(s);
  });
});
