import { db } from '@/db/db';
import { ExplorerClient, type CacheStore } from './client';
import { getLichessToken } from './token';

const dexieCache: CacheStore = {
  async get(key) {
    return db.explorerCache.get(key);
  },
  async set(entry) {
    await db.explorerCache.put(entry);
  },
};

/** The app-wide explorer client: your token, the browser's fetch, answers saved in IndexedDB. */
export const explorer = new ExplorerClient({
  fetchFn: (...args) => fetch(...args),
  getToken: getLichessToken,
  cache: dexieCache,
});

export { getLichessToken, setLichessToken, clearLichessToken } from './token';
export { RATING_BANDS, DEFAULT_BAND_ID, DEFAULT_SPEEDS, getBand } from './bands';
export type { ExplorerData, ExplorerMove, ExplorerOutcome } from './types';
