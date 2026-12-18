import { db, type DrillSessionRow, type MistakeRow } from './db';
import { newCard, recordAttempt, review, type AttemptStats, type Grade, type SrsCard } from '@/lib/srs/scheduler';

export async function getAllCards(): Promise<SrsCard[]> {
  try {
    return await db.srsCards.toArray();
  } catch {
    return [];
  }
}

/** Apply a review to a card (creating it on first use) and save it. */
export async function gradeCard(
  id: string,
  kind: SrsCard['kind'],
  openingId: string,
  grade: Grade,
  stats?: AttemptStats,
  now = Date.now(),
): Promise<SrsCard> {
  let card: SrsCard;
  try {
    card = (await db.srsCards.get(id)) ?? newCard(id, kind, openingId, now);
  } catch {
    card = newCard(id, kind, openingId, now);
  }
  const reviewed = review(card, grade, now);
  const next = stats ? recordAttempt(reviewed, stats) : reviewed;
  try {
    await db.srsCards.put(next);
  } catch {
    /* progress is simply not saved when IndexedDB is unavailable */
  }
  return next;
}

export async function recordMistake(m: Omit<MistakeRow, 'id' | 'at'>): Promise<void> {
  try {
    await db.mistakes.add({ ...m, at: Date.now() });
  } catch {
    /* ignore */
  }
}

export async function saveDrillSession(row: Omit<DrillSessionRow, 'id'>): Promise<void> {
  try {
    await db.drillSessions.add(row);
  } catch {
    /* ignore */
  }
}

export async function getDrillSessions(limit = 50): Promise<DrillSessionRow[]> {
  try {
    return await db.drillSessions.orderBy('startedAt').reverse().limit(limit).toArray();
  } catch {
    return [];
  }
}

export async function getMistakes(): Promise<MistakeRow[]> {
  try {
    return await db.mistakes.toArray();
  } catch {
    return [];
  }
}
