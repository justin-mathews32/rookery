import { describe, expect, it } from 'vitest';
import { OPENING_SOURCES } from '@/data/repertoire/index';
import { compileOpening } from '@/lib/repertoire/compile';
import { allLines } from '@/lib/drill/queue';
import { weakLines, weakScore } from '@/lib/drill/weak';
import { newCard, recordAttempt, review, type SrsCard } from '@/lib/srs/scheduler';

const NOW = new Date(2026, 5, 1).getTime();
const card = (patch: Partial<SrsCard> = {}): SrsCard => ({ ...newCard('x', 'line', 'o', NOW), ...patch });

describe('recordAttempt', () => {
  it('counts runs, runs with a wrong move, and moves', () => {
    let c = card();
    c = recordAttempt(c, { mistakes: 0, moves: 8, firstTry: 8, gaveUp: false });
    c = recordAttempt(c, { mistakes: 2, moves: 8, firstTry: 6, gaveUp: false });
    c = recordAttempt(c, { mistakes: 0, moves: 8, firstTry: 0, gaveUp: true });
    expect([c.attempts, c.failures, c.moves, c.firstTry]).toEqual([3, 2, 24, 14]);
  });
  it('survives a review (the scheduler keeps extra fields)', () => {
    const c = recordAttempt(card(), { mistakes: 1, moves: 4, firstTry: 3, gaveUp: false });
    expect(review(c, 3, NOW).attempts).toBe(1);
  });
});

describe('weakScore', () => {
  it('ranks a line you keep getting wrong above one you know', () => {
    const shaky = card({ attempts: 4, failures: 3, lapses: 2, lastGrade: 2, ease: 1.9, streak: 0 });
    const known = card({ attempts: 4, failures: 0, lastGrade: 5, ease: 2.7, streak: 4, interval: 30 });
    expect(weakScore(shaky)).toBeGreaterThan(weakScore(known));
    expect(weakScore(known)).toBe(0);
  });
  it('a brand new card is not weak', () => {
    expect(weakScore(card())).toBe(0);
  });
  it('more failed runs score higher', () => {
    const once = card({ attempts: 3, failures: 1, lastGrade: 3 });
    const often = card({ attempts: 3, failures: 3, lastGrade: 3 });
    expect(weakScore(often)).toBeGreaterThan(weakScore(once));
  });
});

describe('weakLines', () => {
  const o = compileOpening(OPENING_SOURCES.find((x) => x.id === 'scotch-game')!);
  const lines = allLines(o);
  it('lists practised, struggling lines worst first, and ignores lines with no card', () => {
    const cards = [
      card({ id: lines[0]!.id, openingId: o.id, attempts: 2, failures: 1, lastGrade: 3 }),
      card({ id: lines[1]!.id, openingId: o.id, attempts: 5, failures: 5, lapses: 3, lastGrade: 1, ease: 1.5 }),
      card({ id: lines[2]!.id, openingId: o.id, attempts: 5, failures: 0, lastGrade: 5, ease: 2.8, streak: 5, interval: 40 }),
    ];
    const weak = weakLines([o], cards);
    expect(weak.map((w) => w.line.id)).toEqual([lines[1]!.id, lines[0]!.id]);
    expect(weak[0]!.failures).toBe(5);
  });
  it('respects the limit', () => {
    const cards = lines.map((l) => card({ id: l.id, openingId: o.id, attempts: 2, failures: 2, lastGrade: 1 }));
    expect(weakLines([o], cards, 3)).toHaveLength(3);
  });
});
