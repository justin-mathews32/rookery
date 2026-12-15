import { db, type ReviewRow } from './db';
import type { SavedGame } from '@/lib/play/game';

export async function saveGame(g: Omit<SavedGame, 'id'>): Promise<number | null> {
  try {
    return (await db.games.add(g)) as number;
  } catch {
    return null;
  }
}

export async function getGame(id: number): Promise<SavedGame | undefined> {
  try {
    return await db.games.get(id);
  } catch {
    return undefined;
  }
}

export async function getGames(limit = 100): Promise<SavedGame[]> {
  try {
    return await db.games.orderBy('finishedAt').reverse().limit(limit).toArray();
  } catch {
    return [];
  }
}

export async function deleteGame(id: number): Promise<void> {
  try {
    await db.games.delete(id);
  } catch {
    /* ignore */
  }
}

export async function getReview(gameId: number): Promise<ReviewRow | undefined> {
  try {
    return await db.reviews.get(gameId);
  } catch {
    return undefined;
  }
}

export async function saveReview(row: ReviewRow): Promise<void> {
  try {
    await db.reviews.put(row);
  } catch {
    /* the review simply is not cached */
  }
}
