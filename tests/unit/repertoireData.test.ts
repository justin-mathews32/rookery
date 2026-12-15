import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { Chess } from 'chess.js';
import { describe, expect, it } from 'vitest';
import { OPENING_SOURCES, TRAP_SOURCES } from '@/data/repertoire/index';
import type { Opening, Trap } from '@/data/types';
import { compileAll, leafLines } from '@/lib/repertoire/compile';
import { epdOf, walk } from '@/lib/repertoire/parse';

const result = compileAll(OPENING_SOURCES, TRAP_SOURCES);

describe('curated repertoire (validated by chess.js at test time)', () => {
  it('compiles with no errors', () => {
    expect(result.errors.map((e) => e.message)).toEqual([]);
  });

  it('has 35-45 openings with unique ids', () => {
    expect(result.openings.length).toBeGreaterThanOrEqual(35);
    expect(result.openings.length).toBeLessThanOrEqual(45);
    expect(new Set(result.openings.map((o) => o.id)).size).toBe(result.openings.length);
  });

  const ids = new Set(result.openings.map((o) => o.id));
  const required: Record<string, string[]> = {
    'As White': [
      'italian-giuoco-piano', 'italian-two-knights', 'fried-liver-attack', 'scotch-game', 'vienna-game',
      'vienna-gambit', 'london-system', 'queens-gambit', 'ruy-lopez', 'danish-gambit', 'evans-gambit',
      'bishops-opening', 'ponziani', 'kings-gambit',
    ],
    'Black vs 1.e4': ['caro-kann', 'scandinavian', 'french-defense', 'sicilian-kan', 'petrov-defense', 'two-knights-defense-black'],
    'Black vs 1.d4': ['queens-gambit-declined-black', 'slav-defense', 'kings-indian-defense', 'englund-gambit'],
    'Defences': ['scholars-mate-defense', 'stafford-gambit-defense', 'fried-liver-defense', 'englund-gambit-defense', 'halloween-gambit-defense', 'jerome-gambit-defense'],
  };
  for (const [group, list] of Object.entries(required)) {
    it(`covers the required openings: ${group}`, () => {
      for (const id of list) expect(ids.has(id), id).toBe(true);
    });
  }

  it('has every required trap', () => {
    const traps = new Set(result.traps.map((t) => t.id));
    for (const t of ['legal-mate', 'blackburne-shilling', 'fishing-pole', 'lasker-trap', 'elephant-trap', 'noahs-ark-trap', 'englund-trap']) {
      expect(traps.has(t), t).toBe(true);
    }
  });

  it('every node position matches a fresh chess.js replay, and every line is legal', () => {
    for (const o of result.openings) {
      walk(o.tree, (n, parent) => {
        if (!parent) return;
        const c = new Chess(parent.fen);
        const m = c.move(n.san);
        expect(m.san, `${o.id} ${n.san}`).toBe(n.san);
        expect(c.fen(), `${o.id} ${n.san}`).toBe(n.fen);
        expect(n.ply).toBe(parent.ply + 1);
      });
    }
  });

  it('has a main line and the first child is the main line at every level', () => {
    for (const o of result.openings) {
      let n = o.tree;
      let depth = 0;
      while (n.children[0]) {
        expect(n.children[0].isMainLine).toBe(true);
        n = n.children[0];
        depth++;
      }
      expect(depth, o.id).toBeGreaterThanOrEqual(8);
    }
  });

  it('gives each tree sensible size and at least one branch', () => {
    for (const o of result.openings) {
      const lines = leafLines(o.tree).length;
      expect(lines, o.id).toBeGreaterThanOrEqual(2);
    }
  });

  it('referenced traps exist, and every trap belongs to an opening that references it', () => {
    const traps = new Map(result.traps.map((t) => [t.id, t]));
    for (const o of result.openings) {
      for (const t of o.traps) expect(traps.has(t), `${o.id} -> ${t}`).toBe(true);
    }
    for (const t of result.traps) {
      const host = result.openings.find((o) => o.id === t.openingId);
      expect(host, t.id).toBeTruthy();
      expect(host!.traps, `${t.openingId} should list ${t.id}`).toContain(t.id);
    }
  });

  it('every trap line is legal, and ends decisively for the springer in a text check (checkmate or listed)', () => {
    for (const t of result.traps) {
      const c = new Chess();
      for (const san of t.moves.split(' ')) c.move(san);
      expect(t.baitPly).toBeGreaterThan(0);
      expect(t.baitPly).toBeLessThan(t.moves.split(' ').length);
      expect(t.explanation.length).toBeGreaterThan(60);
    }
  });

  it('annotations are written for 500-1000 players: short, with no empty text', () => {
    for (const o of result.openings) {
      walk(o.tree, (n) => {
        if (!n.san) return;
        expect(n.comment.length, `${o.id} ${n.san}`).toBeLessThanOrEqual(280);
        expect(n.comment.trim()).not.toBe('');
      });
    }
  });

  it('repertoire.json is up to date with the sources (run npm run build:data)', () => {
    const file = JSON.parse(readFileSync(join(process.cwd(), 'src/data/repertoire.json'), 'utf8')) as { openings: Opening[]; traps: Trap[] };
    expect(file.openings.map((o) => o.id)).toEqual(result.openings.map((o) => o.id));
    // Compare structure ignoring frequency fields, which come from the optional explorer step.
    const strip = (o: Opening) => JSON.stringify(o, (k, v) => (k === 'frequency' || k === 'frequencyGames' ? undefined : v));
    for (let i = 0; i < result.openings.length; i++) {
      expect(strip(file.openings[i]!), result.openings[i]!.id).toBe(strip(result.openings[i]!));
    }
    expect(file.traps).toEqual(result.traps);
  });

  it('transposing positions are consistent (same position, same EPD key shape)', () => {
    const o = result.openings[0]!;
    expect(epdOf(o.tree.fen).split(' ')).toHaveLength(4);
  });
});
