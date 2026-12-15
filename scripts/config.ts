import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

export const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
export const CACHE_DIR = join(ROOT, 'scripts', 'cache');
export const DATA_DIR = join(ROOT, 'src', 'data');

/**
 * Rating-band mapping (an assumption, not a measured conversion).
 * Lichess ratings run several hundred points above chess.com ratings at this level, so players at
 * chess.com 500–1000 are best approximated by Lichess Explorer buckets 1000 (1000–1199) and
 * 1200 (1200–1399). Add 1400 here to widen the band.
 */
export const EXPLORER_RATINGS = [1000, 1200];
export const EXPLORER_SPEEDS = ['blitz', 'rapid', 'classical'];

/** Pin the opening dataset to a commit so rebuilds are reproducible. Use "master" to follow upstream. */
export const OPENINGS_REF = 'master';
export const OPENINGS_BASE = `https://raw.githubusercontent.com/lichess-org/chess-openings/${OPENINGS_REF}`;
