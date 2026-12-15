import { describe, expect, it } from 'vitest';
import { parseMovetext } from '@/lib/repertoire/parse';
import {
  acceptableUserMoves, findByPosition, leafPaths, mainLinePath, nodeAtPath, nodesAlongPath, pickWeighted,
  replyWeights, seededRng,
} from '@/lib/repertoire/tree';

const root = parseMovetext(
  't',
  `1. e4 {a} e5 {b}
   (1... c5 {c} 2. Nf3 {d} (2. c3 {e}) 2... d6 {f})
   (1... e6 {g | avoid})
   2. Nf3 {h} Nc6 {i}`,
);

describe('tree traversal', () => {
  it('finds nodes and paths', () => {
    expect(nodeAtPath(root, ['e4', 'c5', 'Nf3'])?.comment).toBe('d');
    expect(nodeAtPath(root, ['e4', 'h5'])).toBeNull();
    expect(nodesAlongPath(root, ['e4', 'e5'])?.map((n) => n.san)).toEqual(['e4', 'e5']);
    expect(nodesAlongPath(root, ['d4'])).toBeNull();
  });

  it('lists the main line and every leaf line', () => {
    expect(mainLinePath(root)).toEqual(['e4', 'e5', 'Nf3', 'Nc6']);
    expect(leafPaths(root).map((p) => p.join(' '))).toEqual([
      'e4 e5 Nf3 Nc6',
      'e4 c5 Nf3 d6',
      'e4 c5 c3',
      'e4 e6',
    ]);
  });

  it('excludes avoid-flagged moves from acceptable choices', () => {
    const e4 = nodeAtPath(root, ['e4'])!;
    expect(e4.children.map((c) => c.san)).toEqual(['e5', 'c5', 'e6']);
    expect(acceptableUserMoves(e4).map((c) => c.san)).toEqual(['e5', 'c5']);
  });

  it('finds a node by position (transposition aware)', () => {
    const n = nodeAtPath(root, ['e4', 'e5', 'Nf3'])!;
    expect(findByPosition(root, n.fen)).toBe(n);
    expect(findByPosition(root, 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1')).toBe(root);
  });

  it('weights replies by frequency, falling back to equal shares', () => {
    const e4 = nodeAtPath(root, ['e4'])!;
    expect(replyWeights(e4.children)).toEqual([1, 1, 1]);
    e4.children[0]!.frequency = 0.6;
    e4.children[1]!.frequency = 0.3;
    const w = replyWeights(e4.children);
    expect(w[0]).toBeCloseTo(0.6);
    expect(w[1]).toBeCloseTo(0.3);
    expect(w[2]).toBeGreaterThan(0); // unknown moves still appear sometimes
    delete e4.children[0]!.frequency;
    delete e4.children[1]!.frequency;
  });

  it('picks replies in proportion to their frequency with a seeded rng', () => {
    const e4 = nodeAtPath(root, ['e4'])!;
    e4.children[0]!.frequency = 0.7;
    e4.children[1]!.frequency = 0.3;
    const rng = seededRng(42);
    const counts: Record<string, number> = {};
    for (let i = 0; i < 4000; i++) {
      const p = pickWeighted(e4.children.slice(0, 2), rng)!;
      counts[p.san] = (counts[p.san] ?? 0) + 1;
    }
    expect(counts['e5']! / 4000).toBeGreaterThan(0.65);
    expect(counts['e5']! / 4000).toBeLessThan(0.75);
    delete e4.children[0]!.frequency;
    delete e4.children[1]!.frequency;
    expect(pickWeighted([], rng)).toBeNull();
  });

  it('seeded rng is deterministic', () => {
    const a = seededRng(7);
    const b = seededRng(7);
    expect([a(), a(), a()]).toEqual([b(), b(), b()]);
  });
});
