import type { Opening, Side, Trap } from '@/data/types';
import type { Repertoire } from '@/data/library';
import { allLines, randomPosition, type DrillLine, type DueQueue, type PositionQuestion } from '@/lib/drill/queue';

export type DrillConfig =
  | { type: 'due' }
  | { type: 'weak' }
  | { type: 'opening'; openingId: string; count: number }
  | { type: 'repertoire'; side: Side; count: number }
  | { type: 'positions'; side?: Side; count: number }
  | { type: 'traps'; trapId?: string };

export type DrillItem =
  | { kind: 'line'; opening: Opening; forced?: string[]; lineId?: string; label: string }
  | { kind: 'trap'; trap: Trap; label: string }
  | { kind: 'position'; q: PositionQuestion; label: string };

export interface Built {
  title: string;
  items: DrillItem[];
}

const pick = <T,>(list: readonly T[], rng: () => number): T => list[Math.floor(rng() * list.length)]!;

function lineItem(rep: Repertoire, l: DrillLine): DrillItem | null {
  const opening = rep.openings.find((o) => o.id === l.openingId);
  return opening ? { kind: 'line', opening, forced: l.path, lineId: l.id, label: opening.name } : null;
}

export function buildItems(cfg: DrillConfig, rep: Repertoire, queue: DueQueue | null, rng: () => number, weak: readonly DrillLine[] = []): Built {
  switch (cfg.type) {
    case 'weak':
      return { title: 'Weak spots', items: weak.map((l) => lineItem(rep, l)).filter((x): x is DrillItem => !!x) };
    case 'due': {
      const lines = [...(queue?.due ?? []), ...(queue?.fresh ?? [])];
      return { title: 'Due today', items: lines.map((l) => lineItem(rep, l)).filter((x): x is DrillItem => !!x) };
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
