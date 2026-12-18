import { describe, expect, it } from 'vitest';
import { OPENING_SOURCES } from '@/data/repertoire/index';
import { compileOpening } from '@/lib/repertoire/compile';
import { allLines } from '@/lib/drill/queue';
import { leafKey } from '@/lib/repertoire/lesson';
import { continueLesson, isFirstVisit, starterOpening } from '@/lib/home';
import { newCard } from '@/lib/srs/scheduler';

const openings = OPENING_SOURCES.map((s) => compileOpening(s));

describe('starterOpening', () => {
  it('is an easy White opening and not an anti-trick lesson', () => {
    const o = starterOpening(openings)!;
    expect(o.side).toBe('white');
    expect(o.category).not.toBe('anti-threat');
    expect(o.difficulty).toBe(1);
  });
  it('falls back to something when nothing is marked easy', () => {
    expect(starterOpening(openings.map((o) => ({ ...o, difficulty: 3 as const })))).not.toBeNull();
    expect(starterOpening([])).toBeNull();
  });
});

describe('isFirstVisit / continueLesson', () => {
  const o = openings.find((x) => x.id === 'scotch-game')!;
  const lines = allLines(o);
  it('is a first visit until something is learned or practised', () => {
    expect(isFirstVisit([], [])).toBe(true);
    expect(isFirstVisit([{ openingId: o.id, leaves: [], updatedAt: 1 }], [])).toBe(true);
    expect(isFirstVisit([{ openingId: o.id, leaves: [leafKey(lines[0]!.path)], updatedAt: 1 }], [])).toBe(false);
    expect(isFirstVisit([], [newCard('x', 'line', o.id, 1)])).toBe(false);
  });
  it('continues the most recently used lesson that is not finished', () => {
    const other = openings.find((x) => x.id === 'london-system')!;
    const rows = [
      { openingId: o.id, leaves: [leafKey(lines[0]!.path)], updatedAt: 100 },
      { openingId: other.id, leaves: [leafKey(allLines(other)[0]!.path)], updatedAt: 200 },
    ];
    const c = continueLesson(openings, rows)!;
    expect(c.opening.id).toBe(other.id);
    expect(c.seen).toBe(1);
    expect(c.total).toBe(allLines(other).length);
  });
  it('skips a lesson whose lines have all been seen, and returns null when none is unfinished', () => {
    const rows = [{ openingId: o.id, leaves: lines.map((l) => leafKey(l.path)), updatedAt: 5 }];
    expect(continueLesson(openings, rows)).toBeNull();
  });
});
