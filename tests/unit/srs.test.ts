import { describe, expect, it } from 'vitest';
import {
  MIN_EASE, START_EASE, addDays, dayStart, gradeRun, isDue, isMastered, newCard, review,
} from '@/lib/srs/scheduler';

const NOW = new Date(2026, 11, 15, 14, 30).getTime();

describe('SM-2 scheduler', () => {
  it('starts due immediately with the default ease', () => {
    const c = newCard('x', 'line', 'o', NOW);
    expect(c.ease).toBe(START_EASE);
    expect(isDue(c, NOW)).toBe(true);
    expect(c.interval).toBe(0);
  });

  it('follows the 1 -> 6 -> interval*ease ladder on perfect reviews', () => {
    let c = newCard('x', 'line', 'o', NOW);
    c = review(c, 5, NOW);
    expect(c.interval).toBe(1);
    expect(c.reps).toBe(1);
    c = review(c, 5, addDays(NOW, 1));
    expect(c.interval).toBe(6);
    const e2 = c.ease;
    c = review(c, 5, addDays(NOW, 7));
    expect(c.interval).toBe(Math.round(6 * e2));
    expect(c.interval).toBeGreaterThan(6);
    expect(c.streak).toBe(3);
  });

  it('increases ease on grade 5, leaves it roughly flat on 4, lowers it on 3', () => {
    const base = newCard('x', 'line', 'o', NOW);
    expect(review(base, 5, NOW).ease).toBeCloseTo(START_EASE + 0.1, 5);
    expect(review(base, 4, NOW).ease).toBeCloseTo(START_EASE, 5);
    expect(review(base, 3, NOW).ease).toBeLessThan(START_EASE);
  });

  it('treats grades below 3 as lapses: reset reps, 1-day interval, ease drops, never below the floor', () => {
    let c = newCard('x', 'line', 'o', NOW);
    c = review(c, 5, NOW);
    c = review(c, 5, addDays(NOW, 1));
    expect(c.interval).toBe(6);
    const lapsed = review(c, 2, addDays(NOW, 7));
    expect(lapsed.reps).toBe(0);
    expect(lapsed.interval).toBe(1);
    expect(lapsed.lapses).toBe(1);
    expect(lapsed.streak).toBe(0);
    expect(lapsed.ease).toBeLessThan(c.ease);
    let low = c;
    for (let i = 0; i < 30; i++) low = review(low, 0, NOW);
    expect(low.ease).toBe(MIN_EASE);
  });

  it('schedules due dates on local midnight boundaries', () => {
    const c = review(newCard('x', 'line', 'o', NOW), 5, NOW);
    expect(c.due).toBe(dayStart(addDays(NOW, 1)));
    expect(isDue(c, NOW)).toBe(false);
    expect(isDue(c, addDays(NOW, 1))).toBe(true);
  });

  it('never lets the interval shrink or stall on successful reviews', () => {
    let c = { ...newCard('x', 'line', 'o', NOW), reps: 3, interval: 2, ease: MIN_EASE };
    c = review(c, 3, NOW);
    expect(c.interval).toBeGreaterThan(2);
  });

  it('marks lines mastered at a 3-week interval', () => {
    const c = newCard('x', 'line', 'o', NOW);
    expect(isMastered({ ...c, interval: 20 })).toBe(false);
    expect(isMastered({ ...c, interval: 21 })).toBe(true);
  });

  it('grades a run from mistakes and hints', () => {
    expect(gradeRun({ mistakes: 0, hints: 0, gaveUp: false })).toBe(5);
    expect(gradeRun({ mistakes: 0, hints: 1, gaveUp: false })).toBe(3);
    expect(gradeRun({ mistakes: 0, hints: 0, softHints: 2, gaveUp: false })).toBe(4);
    expect(gradeRun({ mistakes: 1, hints: 0, gaveUp: false })).toBe(3);
    expect(gradeRun({ mistakes: 2, hints: 0, gaveUp: false })).toBe(2);
    expect(gradeRun({ mistakes: 6, hints: 0, gaveUp: false })).toBe(1);
    expect(gradeRun({ mistakes: 0, hints: 0, gaveUp: true })).toBe(0);
  });
});
