import type { Opening } from '@/data/types';
import { lessonProgress } from '@/lib/repertoire/lesson';
import type { SrsCard } from '@/lib/srs/scheduler';

export interface LessonRow {
  openingId: string;
  leaves: readonly string[];
  updatedAt: number;
}

/**
 * The opening a first-time learner should begin with: the easiest White opening that is not about defending
 * against tricks. (This is a product choice, not a claim about which opening is "best".)
 */
export function starterOpening(openings: readonly Opening[]): Opening | null {
  const easy = openings.filter((o) => o.side === 'white' && o.category !== 'anti-threat' && o.difficulty === 1);
  return easy[0] ?? openings.find((o) => o.side === 'white') ?? openings[0] ?? null;
}

export interface Continue {
  opening: Opening;
  seen: number;
  total: number;
}

/** The unfinished lesson worked on most recently, if any. */
export function continueLesson(openings: readonly Opening[], rows: readonly LessonRow[]): Continue | null {
  const byId = new Map(openings.map((o) => [o.id, o]));
  const recent = [...rows].sort((a, b) => b.updatedAt - a.updatedAt);
  for (const r of recent) {
    const opening = byId.get(r.openingId);
    if (!opening) continue;
    const p = lessonProgress(opening, new Set(r.leaves));
    if (p.total > 0 && p.seen < p.total) return { opening, seen: p.seen, total: p.total };
  }
  return null;
}

/** True when nothing has been learned or practiced yet. */
export function isFirstVisit(rows: readonly LessonRow[], cards: readonly SrsCard[]): boolean {
  return rows.every((r) => r.leaves.length === 0) && cards.length === 0;
}
