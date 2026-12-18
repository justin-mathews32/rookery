import { describe, expect, it } from 'vitest';
import { OPENING_SOURCES } from '@/data/repertoire/index';
import type { FrequencyData } from '@/data/types';
import { compileOpening } from '@/lib/repertoire/compile';
import { buildGuide } from '@/lib/repertoire/guide';
import { epdOf } from '@/lib/repertoire/parse';
import { nodeAtPath } from '@/lib/repertoire/tree';

const italian = compileOpening(OPENING_SOURCES.find((o) => o.id === 'italian-giuoco-piano')!);
const afterNf3 = nodeAtPath(italian.tree, ['e4', 'e5', 'Nf3'])!;
const afterE4 = nodeAtPath(italian.tree, ['e4'])!;

const freq = (epd: string, moves: { san: string; games: number }[]): FrequencyData => {
  const total = moves.reduce((n, m) => n + m.games, 0);
  return {
    generatedAt: 'x',
    source: 'test',
    ratings: [1000],
    speeds: ['blitz'],
    positions: { [epd]: { total, moves: moves.map((m) => ({ ...m, share: m.games / total })) } },
  };
};

describe('buildGuide', () => {
  it('lists the book replies with their kinds and explanations when there is no popularity data', () => {
    const g = buildGuide(afterNf3, 'white', null);
    expect(g.mover).toBe('opponent');
    expect(g.total).toBeNull();
    expect(g.rows.map((r) => r.san)).toEqual(expect.arrayContaining(['Nc6', 'd6', 'Nf6']));
    for (const r of g.rows) {
      expect(r.book).not.toBeNull();
      expect(r.explanation.length).toBeGreaterThan(10);
      expect(r.role).not.toBe('not-in-book');
    }
    expect(g.rows.find((r) => r.san === 'Nc6')!.role).toBe('main-reply');
  });

  it('adds moves players choose that are not in the book, ordered by popularity', () => {
    const f = freq(epdOf(afterNf3.fen), [
      { san: 'Nc6', games: 6000 },
      { san: 'Nf6', games: 1500 },
      { san: 'Qh4', games: 900 }, // legal, but not in the book
      { san: 'Bc4', games: 50 }, // illegal for Black here
      { san: 'a6', games: 100 },
    ]);
    const g = buildGuide(afterNf3, 'white', f);
    expect(g.total).toBe(8550);
    const a6 = g.rows.find((r) => r.san === 'a6');
    expect(a6?.role).toBe('not-in-book');
    expect(a6?.book).toBeNull();
    expect(a6?.explanation).toMatch(/not part of your book/);
    expect(a6?.share).toBeCloseTo(100 / 8550);
    // Popularity order for the ones the data knows about.
    const order = g.rows.map((r) => r.san);
    expect(order.indexOf('Nc6')).toBeLessThan(order.indexOf('Nf6'));
    // Illegal moves in the data are ignored.
    expect(order).toContain('Qh4');
    expect(order).not.toContain('Bc4');
  });

  it('puts your recommended move first on your own turn', () => {
    const g = buildGuide(nodeAtPath(italian.tree, ['e4', 'e5'])!, 'white', null);
    expect(g.mover).toBe('user');
    expect(g.rows[0]!.role).toBe('recommended');
    expect(g.rows[0]!.san).toBe('Nf3');
  });

  it('ignores popularity data from too few games', () => {
    const f = freq(epdOf(afterE4.fen), [{ san: 'c5', games: 10 }]);
    const g = buildGuide(afterE4, 'white', f);
    expect(g.total).toBeNull();
    expect(g.rows.some((r) => r.san === 'c5')).toBe(false);
  });
});
