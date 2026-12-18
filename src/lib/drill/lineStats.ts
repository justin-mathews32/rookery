import type { Opening } from '@/data/types';
import { MASTERED_INTERVAL_DAYS, type SrsCard } from '@/lib/srs/scheduler';
import { leafKey } from '@/lib/repertoire/lesson';
import { allLines, type DrillLine } from './queue';
import { weakScore } from './weak';

export type LineStatus = 'new' | 'seen' | 'learning' | 'known' | 'mastered';

export interface LineStat {
  line: DrillLine;
  status: LineStatus;
  attempts: number;
  /** Share of your moves that were right the first time, or null before any practice. */
  accuracy: number | null;
  lastPracticed: number | null;
  weak: boolean;
}

export interface OpeningStats {
  opening: Opening;
  lines: LineStat[];
  practiced: number;
  mastered: number;
  /** Overall first-try accuracy across the opening, or null before any practice. */
  accuracy: number | null;
}

/** "1. e4 e5 2. Nf3 Nc6" for a list of SAN moves. */
export function formatLine(path: readonly string[]): string {
  return path.map((san, i) => (i % 2 === 0 ? `${i / 2 + 1}. ${san}` : san)).join(' ');
}

export function lineStatus(card: SrsCard | undefined, seenInLearn: boolean): LineStatus {
  if (!card) return seenInLearn ? 'seen' : 'new';
  if (card.interval >= MASTERED_INTERVAL_DAYS) return 'mastered';
  return card.streak >= 3 ? 'known' : 'learning';
}

/** Per-line practice record for every opening: what has been practiced, how accurately, and what is still weak. */
export function openingStats(
  openings: readonly Opening[],
  cards: readonly SrsCard[],
  learned: ReadonlyMap<string, ReadonlySet<string>>,
): OpeningStats[] {
  const byId = new Map(cards.map((c) => [c.id, c]));
  return openings.map((opening) => {
    const lines = allLines(opening).map((line): LineStat => {
      const card = byId.get(line.id);
      const moves = card?.moves ?? 0;
      return {
        line,
        status: lineStatus(card, !!learned.get(opening.id)?.has(leafKey(line.path))),
        attempts: card?.attempts ?? (card ? card.reps + card.lapses : 0),
        accuracy: moves > 0 ? (card?.firstTry ?? 0) / moves : null,
        lastPracticed: card?.lastReviewed ?? null,
        weak: card ? weakScore(card) >= 0.75 : false,
      };
    });
    const withMoves = cards.filter((c) => c.openingId === opening.id && c.kind === 'line' && (c.moves ?? 0) > 0);
    const moves = withMoves.reduce((n, c) => n + (c.moves ?? 0), 0);
    const right = withMoves.reduce((n, c) => n + (c.firstTry ?? 0), 0);
    return {
      opening,
      lines,
      practiced: lines.filter((l) => l.status === 'learning' || l.status === 'known' || l.status === 'mastered').length,
      mastered: lines.filter((l) => l.status === 'mastered').length,
      accuracy: moves > 0 ? right / moves : null,
    };
  });
}
