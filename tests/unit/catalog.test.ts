import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { Chess } from 'chess.js';
import { describe, expect, it } from 'vitest';
import type { CatalogEntry } from '@/data/types';
import { buildCatalog, continuations, nameForMoves } from '@/lib/catalog';
import { parseExplorerResponse } from '@/lib/repertoire/frequencies';

const file = JSON.parse(readFileSync(join(process.cwd(), 'src/data/catalog.json'), 'utf8')) as { entries: CatalogEntry[] };
const cat = buildCatalog(file.entries);

const play = (sans: string[]) => {
  const c = new Chess();
  const uci = sans.map((s) => {
    const m = c.move(s);
    return m.from + m.to + (m.promotion ?? '');
  });
  return { uci, fen: c.fen() };
};

describe('opening catalog', () => {
  it('has thousands of entries with valid ECO codes and positions', () => {
    expect(cat.entries.length).toBeGreaterThan(3000);
    for (const e of cat.entries.slice(0, 500)) {
      expect(e.eco).toMatch(/^[A-E]\d\d$/);
      expect(e.epd.split(' ')).toHaveLength(4);
      expect(e.ply).toBe(e.uci.split(' ').length);
    }
  });

  it('every entry replays legally to its stored position', () => {
    for (let i = 0; i < cat.entries.length; i += 37) {
      const e = cat.entries[i]!;
      const c = new Chess();
      for (const u of e.uci.split(' ')) c.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] });
      expect(c.fen().split(' ').slice(0, 4).join(' ')).toBe(e.epd);
    }
  });

  it('names positions, including by transposition', () => {
    const a = play(['e4', 'e5', 'Nf3', 'Nc6', 'Bc4']);
    expect(nameForMoves(cat, a.uci, a.fen)?.name).toMatch(/Italian Game/);
    const b = play(['e4', 'e5', 'Nf3', 'Nc6', 'Bc4', 'Bc5']);
    expect(nameForMoves(cat, b.uci, b.fen)?.name).toMatch(/Giuoco Piano/);
    // transposition: same position reached in a different order
    const c = play(['Nf3', 'Nc6', 'e4', 'e5', 'Bc4']);
    expect(nameForMoves(cat, c.uci, c.fen)?.name).toMatch(/Italian Game/);
  });

  it('lists continuations with named openings', () => {
    const s = play(['e4', 'e5', 'Nf3', 'Nc6']);
    const list = continuations(cat, s.uci, s.fen);
    const sans = list.map((l) => l.san);
    expect(sans).toContain('Bc4');
    expect(sans).toContain('Bb5');
    expect(sans).toContain('d4');
    const bc4 = list.find((l) => l.san === 'Bc4')!;
    expect(bc4.exact).toBe(true);
    expect(bc4.name).toMatch(/Italian/);
    expect(bc4.lines).toBeGreaterThan(5);
    // sorted by number of lines, most popular systems first
    expect(list[0]!.lines).toBeGreaterThanOrEqual(list[list.length - 1]!.lines);
  });

  it('lists first moves from the start position', () => {
    const start = play([]);
    const list = continuations(cat, start.uci, start.fen);
    expect(list.map((l) => l.san)).toEqual(expect.arrayContaining(['e4', 'd4', 'c4', 'Nf3']));
  });
});

describe('explorer response parsing', () => {
  it('converts game counts to shares, most played first', () => {
    const r = parseExplorerResponse({
      white: 100, draws: 20, black: 80,
      moves: [
        { san: 'Nf3', white: 10, draws: 5, black: 5 },
        { san: 'e5', white: 60, draws: 10, black: 50 },
        { san: 'c5', white: 0, draws: 0, black: 0 },
      ],
    });
    expect(r.total).toBe(140);
    expect(r.moves.map((m) => m.san)).toEqual(['e5', 'Nf3']);
    expect(r.moves[0]!.share).toBeCloseTo(120 / 140);
    expect(r.moves.reduce((a, m) => a + m.share, 0)).toBeCloseTo(1);
  });
  it('handles empty and malformed responses', () => {
    expect(parseExplorerResponse({})).toEqual({ total: 0, moves: [] });
    expect(parseExplorerResponse(null)).toEqual({ total: 0, moves: [] });
  });
});
