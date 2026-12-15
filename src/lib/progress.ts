import type { MistakeRow } from '@/db/db';
import type { SavedGame } from '@/lib/play/game';

/** YYYY-MM-DD for a local date. */
export const dayKey = (d: Date): string =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

export function addDaysKey(key: string, delta: number): string {
  const [y, m, d] = key.split('-').map(Number) as [number, number, number];
  return dayKey(new Date(y, m - 1, d + delta));
}

export interface Streak {
  /** Consecutive active days ending today, or ending yesterday if today has no activity yet. */
  current: number;
  longest: number;
  /** True when today already counts. */
  activeToday: boolean;
}

/** `activeDays` are the YYYY-MM-DD keys on which something was practised. */
export function computeStreak(activeDays: Iterable<string>, today: string): Streak {
  const set = new Set(activeDays);
  const activeToday = set.has(today);
  let cursor = activeToday ? today : addDaysKey(today, -1);
  let current = 0;
  while (set.has(cursor)) {
    current++;
    cursor = addDaysKey(cursor, -1);
  }
  const sorted = [...set].sort();
  let longest = 0;
  let run = 0;
  let prev: string | null = null;
  for (const k of sorted) {
    run = prev && addDaysKey(prev, 1) === k ? run + 1 : 1;
    longest = Math.max(longest, run);
    prev = k;
  }
  return { current, longest, activeToday };
}

/** The last `n` days (oldest first) with whether each one was active. */
export function recentDays(activeDays: ReadonlySet<string>, today: string, n: number): { day: string; active: boolean }[] {
  return Array.from({ length: n }, (_, i) => {
    const day = addDaysKey(today, i - (n - 1));
    return { day, active: activeDays.has(day) };
  });
}

export interface LevelRecord {
  level: string;
  wins: number;
  draws: number;
  losses: number;
  games: number;
}

/** Win/draw/loss per bot level. Imported games and games with an unknown result are ignored. */
export function recordByLevel(games: readonly SavedGame[]): LevelRecord[] {
  const map = new Map<string, LevelRecord>();
  for (const g of games) {
    if (g.botLevel === 'imported' || g.result === '*') continue;
    const r = map.get(g.botLevel) ?? { level: g.botLevel, wins: 0, draws: 0, losses: 0, games: 0 };
    r.games++;
    if (g.result === '1/2-1/2') r.draws++;
    else if ((g.result === '1-0') === (g.userSide === 'white')) r.wins++;
    else r.losses++;
    map.set(g.botLevel, r);
  }
  return [...map.values()];
}

export interface OpeningMistakes {
  openingId: string;
  count: number;
  /** The position (ply) where the most mistakes happened, with the most common wrong move. */
  worstPly: number;
  worstWrong: string;
  worstCorrect: string;
  worstCount: number;
}

/** Openings ranked by how many drill mistakes were made in them, with the single worst position. */
export function mistakesByOpening(rows: readonly MistakeRow[]): OpeningMistakes[] {
  const byOpening = new Map<string, MistakeRow[]>();
  for (const r of rows) byOpening.set(r.openingId, [...(byOpening.get(r.openingId) ?? []), r]);
  const out: OpeningMistakes[] = [];
  for (const [openingId, list] of byOpening) {
    const perSpot = new Map<string, { ply: number; wrong: Map<string, number>; correct: string; n: number }>();
    for (const r of list) {
      const key = `${r.ply}|${r.correct}`;
      const s = perSpot.get(key) ?? { ply: r.ply, wrong: new Map(), correct: r.correct, n: 0 };
      s.n++;
      s.wrong.set(r.wrong, (s.wrong.get(r.wrong) ?? 0) + 1);
      perSpot.set(key, s);
    }
    const worst = [...perSpot.values()].sort((a, b) => b.n - a.n || a.ply - b.ply)[0]!;
    const wrong = [...worst.wrong.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] ?? '';
    out.push({ openingId, count: list.length, worstPly: worst.ply, worstWrong: wrong, worstCorrect: worst.correct, worstCount: worst.n });
  }
  return out.sort((a, b) => b.count - a.count || a.openingId.localeCompare(b.openingId));
}
