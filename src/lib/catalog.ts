import { Chess } from 'chess.js';
import type { CatalogEntry } from '@/data/types';

export interface Catalog {
  entries: CatalogEntry[];
  byEpd: Map<string, CatalogEntry>;
}

interface CatalogFile {
  source: string;
  license: string;
  entries: CatalogEntry[];
}

export function buildCatalog(entries: CatalogEntry[]): Catalog {
  const byEpd = new Map<string, CatalogEntry>();
  // Prefer the shortest line (the "main" name) when several entries share a position.
  for (const e of entries) {
    const prev = byEpd.get(e.epd);
    if (!prev || e.ply < prev.ply) byEpd.set(e.epd, e);
  }
  return { entries, byEpd };
}

let cached: Promise<Catalog> | null = null;
export function loadCatalog(): Promise<Catalog> {
  cached ??= import('@/data/catalog.json').then((m) => buildCatalog((m.default as CatalogFile).entries));
  return cached;
}

export const epdOfFen = (fen: string): string => fen.split(' ').slice(0, 4).join(' ');

/** The named opening for a position: exact position match first, otherwise the longest named prefix. */
export function nameForMoves(cat: Catalog, uciMoves: readonly string[], fen: string): CatalogEntry | null {
  const exact = cat.byEpd.get(epdOfFen(fen));
  if (exact) return exact;
  const played = uciMoves.join(' ');
  let best: CatalogEntry | null = null;
  for (const e of cat.entries) {
    if ((played === e.uci || played.startsWith(e.uci + ' ')) && (!best || e.ply > best.ply)) best = e;
  }
  return best;
}

export interface Continuation {
  uci: string;
  san: string;
  /** Number of named openings reachable through this move. */
  lines: number;
  /** The name reached immediately by this move, if any; otherwise the shortest line below it. */
  name: string;
  eco: string;
  /** True when `name` belongs to the position right after this move. */
  exact: boolean;
}

/** Named continuations from a position reached by `uciMoves` from the standard start. */
export function continuations(cat: Catalog, uciMoves: readonly string[], fen: string): Continuation[] {
  const prefix = uciMoves.join(' ');
  const depth = uciMoves.length;
  const groups = new Map<string, CatalogEntry[]>();
  for (const e of cat.entries) {
    if (e.ply <= depth) continue;
    if (prefix && !e.uci.startsWith(prefix + ' ')) continue;
    const next = e.uci.split(' ')[depth]!;
    const g = groups.get(next);
    if (g) g.push(e);
    else groups.set(next, [e]);
  }
  const out: Continuation[] = [];
  for (const [uci, list] of groups) {
    const chess = new Chess(fen);
    let san: string;
    try {
      san = chess.move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] }).san;
    } catch {
      continue;
    }
    const exactEntry = list.find((e) => e.ply === depth + 1);
    const shortest = [...list].sort((a, b) => a.ply - b.ply || a.name.length - b.name.length)[0]!;
    const shown = exactEntry ?? shortest;
    out.push({ uci, san, lines: list.length, name: shown.name, eco: shown.eco, exact: !!exactEntry });
  }
  return out.sort((a, b) => b.lines - a.lines || a.san.localeCompare(b.san));
}
