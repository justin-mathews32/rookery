/**
 * Spaced repetition (SM-2 style).
 *
 * grade 0..5:  5 perfect · 4 minor hesitation · 3 recalled with a mistake or a hint ·
 *              2 two mistakes · 1 many mistakes · 0 gave up.
 * Grades below 3 are lapses: the card restarts from a 1-day interval and its ease drops.
 */
export type Grade = 0 | 1 | 2 | 3 | 4 | 5;

export interface SrsCard {
  /** `openingId:leaf path` for a line, or `trap:<trapId>`. */
  id: string;
  kind: 'line' | 'trap' | 'position';
  openingId: string;
  /** Epoch ms at which the card is due (a local-midnight boundary). */
  due: number;
  ease: number;
  /** Current interval in days. */
  interval: number;
  /** Consecutive successful reviews. */
  reps: number;
  /** Consecutive reviews graded 4 or 5. */
  streak: number;
  lapses: number;
  lastGrade: Grade | null;
  lastReviewed: number | null;
  createdAt: number;
  /** Practice counters (absent on cards saved by older versions): runs, runs with a wrong move or a give-up, and your moves. */
  attempts?: number;
  failures?: number;
  moves?: number;
  firstTry?: number;
}

export const MIN_EASE = 1.3;
export const START_EASE = 2.5;
/** A line counts as mastered once its interval reaches this many days. */
export const MASTERED_INTERVAL_DAYS = 21;
const DAY = 24 * 60 * 60 * 1000;

export function dayStart(ms: number): number {
  const d = new Date(ms);
  return new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
}

export function addDays(ms: number, days: number): number {
  const d = new Date(dayStart(ms));
  d.setDate(d.getDate() + days);
  return d.getTime();
}

export function newCard(id: string, kind: SrsCard['kind'], openingId: string, now: number): SrsCard {
  return {
    id, kind, openingId, due: dayStart(now), ease: START_EASE, interval: 0, reps: 0, streak: 0,
    lapses: 0, lastGrade: null, lastReviewed: null, createdAt: now,
  };
}

export interface AttemptStats {
  mistakes: number;
  moves: number;
  firstTry: number;
  gaveUp: boolean;
}

/** Add one practice run to a card's counters. */
export function recordAttempt(card: SrsCard, a: AttemptStats): SrsCard {
  return {
    ...card,
    attempts: (card.attempts ?? 0) + 1,
    failures: (card.failures ?? 0) + (a.mistakes > 0 || a.gaveUp ? 1 : 0),
    moves: (card.moves ?? 0) + a.moves,
    firstTry: (card.firstTry ?? 0) + a.firstTry,
  };
}

export function isDue(card: SrsCard, now: number): boolean {
  return card.due <= now;
}

export function review(card: SrsCard, grade: Grade, now: number): SrsCard {
  let { ease, interval, reps, streak, lapses } = card;
  if (grade < 3) {
    reps = 0;
    streak = 0;
    interval = 1;
    lapses += 1;
    ease = Math.max(MIN_EASE, ease - 0.2);
  } else {
    if (reps === 0) interval = 1;
    else if (reps === 1) interval = 6;
    else interval = Math.max(interval + 1, Math.round(interval * ease));
    reps += 1;
    streak = grade >= 4 ? streak + 1 : 0;
    ease = Math.max(MIN_EASE, ease + (0.1 - (5 - grade) * (0.08 + (5 - grade) * 0.02)));
  }
  return { ...card, ease, interval, reps, streak, lapses, lastGrade: grade, lastReviewed: now, due: addDays(now, interval) };
}

/** Convert what happened during a run into a grade. */
export function gradeRun(input: { mistakes: number; hints: number; softHints?: number; gaveUp: boolean }): Grade {
  if (input.gaveUp) return 0;
  const soft = input.softHints ?? 0;
  if (input.mistakes === 0 && input.hints === 0) return soft === 0 ? 5 : 4; // a nudge (piece or square) costs one grade
  if (input.mistakes === 0 && input.hints <= 1) return 3;
  if (input.mistakes === 1) return 3;
  if (input.mistakes === 2) return 2;
  return 1;
}

export function isMastered(card: SrsCard): boolean {
  return card.interval >= MASTERED_INTERVAL_DAYS;
}

export { DAY };
