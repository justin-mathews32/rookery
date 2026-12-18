import type { Opening } from '@/data/types';
import { MASTERED_INTERVAL_DAYS, type Grade, type SrsCard } from '@/lib/srs/scheduler';
import { allLines, type DrillLine } from './queue';

export interface WeakLine {
  line: DrillLine;
  /** Higher means the learner needs this line more. */
  score: number;
  attempts: number;
  /** Runs with a wrong move (or a give-up). */
  failures: number;
  lapses: number;
  lastGrade: Grade | null;
}

const MIN_SCORE = 0.75;

/** How much a practised line needs attention, from its review record. Lines never practised score 0 (they are new, not weak). */
export function weakScore(card: SrsCard): number {
  const attempts = card.attempts ?? 0;
  const failures = card.failures ?? 0;
  let score = failures * (0.5 + failures / Math.max(1, attempts)); // more wrong runs, and a higher share of them
  score += card.lapses * 1;
  if (card.lastGrade !== null && card.lastGrade < 4) score += (4 - card.lastGrade) * 0.5;
  score += Math.max(0, 2.5 - card.ease);
  // What you already know well counts for less.
  score -= card.streak * 0.4;
  if (card.interval >= MASTERED_INTERVAL_DAYS) score -= 1;
  return Math.max(0, score);
}

/** The lines the learner gets wrong most, worst first. */
export function weakLines(openings: readonly Opening[], cards: readonly SrsCard[], limit = 10): WeakLine[] {
  const byId = new Map(cards.map((c) => [c.id, c]));
  const out: WeakLine[] = [];
  for (const o of openings) {
    for (const line of allLines(o)) {
      const card = byId.get(line.id);
      if (!card) continue;
      const score = weakScore(card);
      if (score >= MIN_SCORE) {
        out.push({ line, score, attempts: card.attempts ?? 0, failures: card.failures ?? 0, lapses: card.lapses, lastGrade: card.lastGrade });
      }
    }
  }
  return out.sort((a, b) => b.score - a.score).slice(0, limit);
}
