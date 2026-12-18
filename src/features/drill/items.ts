import type { Opening, Side, Trap } from '@/data/types';
import type { Repertoire } from '@/data/library';
import type { SavedPosition } from '@/lib/explore/saved';
import { allLines, randomPosition, type DrillLine, type DueQueue, type PositionQuestion } from '@/lib/drill/queue';

export type DrillConfig =
  | { type: 'due' }
  | { type: 'weak' }
  | { type: 'saved' }
  | { type: 'opening'; openingId: string; count: number }
  | { type: 'repertoire'; side: Side; count: number }
  | { type: 'positions'; side?: Side; count: number }
  | { type: 'traps'; trapId?: string };

export type DrillItem =
  | { kind: 'line'; opening: Opening; forced?: string[]; lineId?: string; label: string }
  | { kind: 'trap'; trap: Trap; label: string }
  | { kind: 'position'; q: PositionQuestion; label: string }
  /** A position saved from Explore: find a move Stockfish approves of. */
  | { kind: 'saved'; saved: SavedPosition; label: string };

export interface Built {
  title: string;
  items: DrillItem[];
}

const pick = <T,>(list: readonly T[], rng: () => number): T => list[Math.floor(rng() * list.length)]!;

const savedItem = (p: SavedPosition): DrillItem => ({ kind: 'saved', saved: p, label: p.openingName ?? 'Saved position' });

function lineItem(rep: Repertoire, l: DrillLine): DrillItem | null {
  const opening = rep.openings.find((o) => o.id === l.openingId);
  return opening ? { kind: 'line', opening, forced: l.path, lineId: l.id, label: opening.name } : null;
}

export function buildItems(cfg: DrillConfig, rep: Repertoire, queue: DueQueue | null, rng: () => number, weak: readonly DrillLine[] = [], savedAll: readonly SavedPosition[] = []): Built {
  switch (cfg.type) {
    case 'saved': {
      const dueIds = new Set((queue?.saved ?? []).map((p) => p.epd));
      const ordered = [...savedAll].sort((a, b) => Number(dueIds.has(b.epd)) - Number(dueIds.has(a.epd)) || a.addedAt - b.addedAt);
      return { title: 'Saved positions', items: ordered.map(savedItem) };
    }
    case 'weak':
      return { title: 'Weak spots', items: weak.map((l) => lineItem(rep, l)).filter((x): x is DrillItem => !!x) };
    case 'due': {
      const lines = [...(queue?.due ?? []), ...(queue?.fresh ?? [])];
      const items = [...lines.map((l) => lineItem(rep, l)).filter((x): x is DrillItem => !!x), ...(queue?.saved ?? []).map(savedItem)];
      return { title: 'Due today', items };
    }
    case 'opening': {
      const o = rep.openings.find((x) => x.id === cfg.openingId);
      if (!o) return { title: 'Drill', items: [] };
      return { title: o.name, items: Array.from({ length: cfg.count }, () => ({ kind: 'line', opening: o, label: o.name }) as DrillItem) };
    }
    case 'repertoire': {
      const pool = rep.openings.filter((o) => o.side === cfg.side && allLines(o).length > 0);
      return {
        title: `My ${cfg.side === 'white' ? 'White' : 'Black'} repertoire`,
        items: Array.from({ length: cfg.count }, () => {
          const o = pick(pool, rng);
          return { kind: 'line', opening: o, label: o.name } as DrillItem;
        }),
      };
    }
    case 'positions': {
      const items: DrillItem[] = [];
      for (let i = 0; i < cfg.count; i++) {
        const q = randomPosition(rep.openings, rng, cfg.side);
        if (q) items.push({ kind: 'position', q, label: q.opening.name });
      }
      return { title: 'Random positions', items };
    }
    case 'traps': {
      const traps = cfg.trapId ? rep.traps.filter((t) => t.id === cfg.trapId) : rep.traps;
      return { title: 'Trap drills', items: traps.map((t) => ({ kind: 'trap', trap: t, label: t.name }) as DrillItem) };
    }
  }
}
