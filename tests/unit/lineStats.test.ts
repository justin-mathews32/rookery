import { describe, expect, it } from 'vitest';
import { OPENING_SOURCES } from '@/data/repertoire/index';
import { compileOpening } from '@/lib/repertoire/compile';
import { allLines } from '@/lib/drill/queue';
import { formatLine, lineStatus, openingStats } from '@/lib/drill/lineStats';
import { newCard, type SrsCard } from '@/lib/srs/scheduler';

const NOW = new Date(2026, 5, 1).getTime();
const card = (patch: Partial<SrsCard>): SrsCard => ({ ...newCard('x', 'line', 'o', NOW), ...patch });

describe('formatLine', () => {
  it('numbers the moves', () => {
    expect(formatLine(['e4', 'e5', 'Nf3'])).toBe('1. e4 e5 2. Nf3');
    expect(formatLine([])).toBe('');
  });
});

describe('lineStatus', () => {
  it('moves from new to seen, learning, known and mastered', () => {
    expect(lineStatus(undefined, false)).toBe('new');
    expect(lineStatus(undefined, true)).toBe('seen');
    expect(lineStatus(card({ streak: 1, interval: 1 }), true)).toBe('learning');
    expect(lineStatus(card({ streak: 3, interval: 6 }), true)).toBe('known');
    expect(lineStatus(card({ streak: 5, interval: 30 }), true)).toBe('mastered');
  });
});

describe('openingStats', () => {
  const o = compileOpening(OPENING_SOURCES.find((x) => x.id === 'scotch-game')!);
  const lines = allLines(o);
  it('reports practiced lines, accuracy and weak lines', () => {
    const cards = [
      card({ id: lines[0]!.id, openingId: o.id, attempts: 3, failures: 0, moves: 18, firstTry: 18, streak: 3, interval: 6, lastReviewed: NOW }),
      card({ id: lines[1]!.id, openingId: o.id, attempts: 2, failures: 2, moves: 12, firstTry: 6, lapses: 2, lastGrade: 1, ease: 1.7, lastReviewed: NOW }),
    ];
    const s = openingStats([o], cards, new Map([[o.id, new Set()]]))[0]!;
    expect(s.lines).toHaveLength(lines.length);
    expect(s.practiced).toBe(2);
    expect(s.accuracy).toBeCloseTo(24 / 30);
    expect(s.lines[0]!.accuracy).toBe(1);
    expect(s.lines[0]!.weak).toBe(false);
    expect(s.lines[1]!.weak).toBe(true);
    expect(s.lines[2]!.status).toBe('new');
    expect(s.lines[2]!.accuracy).toBeNull();
  });
  it('has no accuracy before anything is practiced', () => {
    const s = openingStats([o], [], new Map())[0]!;
    expect(s.accuracy).toBeNull();
    expect(s.practiced).toBe(0);
  });
});
