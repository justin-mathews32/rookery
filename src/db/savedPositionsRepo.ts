import type { SavedPosition } from '@/lib/explore/saved';
import { db } from './db';

export async function getSavedPositions(): Promise<SavedPosition[]> {
  try {
    return await db.savedPositions.orderBy('addedAt').toArray();
  } catch {
    return [];
  }
}

export async function getSavedPosition(epd: string): Promise<SavedPosition | undefined> {
  try {
    return await db.savedPositions.get(epd);
  } catch {
    return undefined;
  }
}

/** Returns false when the browser could not store it (for example IndexedDB is blocked). */
export async function savePosition(p: SavedPosition): Promise<boolean> {
  try {
    await db.savedPositions.put(p);
    return true;
  } catch {
    return false;
  }
}

export async function removeSavedPosition(epd: string): Promise<void> {
  try {
    await db.savedPositions.delete(epd);
    await db.srsCards.delete(`pos:${epd}`);
  } catch {
    /* nothing to remove */
  }
}
