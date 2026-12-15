import { db, type ActivityRow } from './db';

export const localDay = (d = new Date()): string =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

export async function getVisitedLeaves(openingId: string): Promise<Set<string>> {
  try {
    const row = await db.lessonProgress.get(openingId);
    return new Set(row?.leaves ?? []);
  } catch {
    return new Set();
  }
}

export async function markLeafVisited(openingId: string, leaf: string): Promise<Set<string>> {
  try {
    const row = await db.lessonProgress.get(openingId);
    const leaves = new Set(row?.leaves ?? []);
    leaves.add(leaf);
    await db.lessonProgress.put({ openingId, leaves: [...leaves], updatedAt: Date.now() });
    return leaves;
  } catch {
    return new Set([leaf]);
  }
}

export async function getAllLessonProgress(): Promise<Map<string, Set<string>>> {
  try {
    const rows = await db.lessonProgress.toArray();
    return new Map(rows.map((r) => [r.openingId, new Set(r.leaves)]));
  } catch {
    return new Map();
  }
}

export async function recordActivity(kind: keyof Omit<ActivityRow, 'day'>): Promise<void> {
  try {
    const day = localDay();
    const row = (await db.activity.get(day)) ?? { day, lessons: 0, drills: 0, games: 0, reviews: 0 };
    row[kind] += 1;
    await db.activity.put(row);
  } catch {
    /* IndexedDB unavailable: progress simply is not recorded */
  }
}
