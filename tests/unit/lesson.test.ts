import { describe, expect, it } from 'vitest';
import type { Opening } from '@/data/types';
import { branchPointIndexes, breadcrumb, commonPrefix, leafKey, lessonProgress, nextStep, nextUnvisitedLeaf } from '@/lib/repertoire/lesson';
import { parseMovetext } from '@/lib/repertoire/parse';
import { nodeAtPath } from '@/lib/repertoire/tree';

const tree = parseMovetext(
  't',
  `1. e4 {a} e5 {b}
   (1... c5 {c} 2. Nf3 {d} (2. c3 {e}) 2... d6 {f})
   2. Nf3 {g} Nc6 {h}`,
);
const opening = { id: 't', side: 'white', tree } as unknown as Opening;

describe('lesson logic', () => {
  it('finds where two lines fork', () => {
    expect(commonPrefix(['e4', 'e5', 'Nf3'], ['e4', 'c5', 'Nf3'])).toEqual(['e4']);
    expect(commonPrefix(['e4'], ['e4', 'e5'])).toEqual(['e4']);
    expect(commonPrefix(['d4'], ['e4'])).toEqual([]);
  });

  it('says who moves next and what the options are', () => {
    const root = tree;
    expect(nextStep(root, 'white')).toMatchObject({ mover: 'user' });
    expect(nextStep(root, 'black')).toMatchObject({ mover: 'opponent' });
    const afterE4 = nodeAtPath(tree, ['e4'])!;
    expect(nextStep(afterE4, 'white')).toMatchObject({ mover: 'opponent' });
    expect(nextStep(afterE4, 'white')!.options.map((o) => o.san)).toEqual(['e5', 'c5']);
    const leaf = nodeAtPath(tree, ['e4', 'e5', 'Nf3', 'Nc6'])!;
    expect(nextStep(leaf, 'white')).toBeNull();
  });

  it('finds branching points along a path', () => {
    expect(branchPointIndexes(tree, ['e4', 'c5', 'Nf3'])).toEqual([1, 2]);
    expect(branchPointIndexes(tree, ['e4', 'e5', 'Nf3', 'Nc6'])).toEqual([1]);
  });

  it('builds a breadcrumb that marks forks', () => {
    const crumbs = breadcrumb(opening, ['e4', 'c5']);
    expect(crumbs.map((c) => c.san)).toEqual(['e4', 'c5']);
    expect(crumbs[0]!.fork).toBe(true);
    expect(crumbs[1]!.path).toEqual(['e4', 'c5']);
  });

  it('tracks progress and proposes the next unseen line', () => {
    const lines = ['e4 e5 Nf3 Nc6', 'e4 c5 Nf3 d6', 'e4 c5 c3'];
    expect(lessonProgress(opening, new Set())).toEqual({ total: 3, seen: 0 });
    expect(lessonProgress(opening, new Set([lines[0]!]))).toEqual({ total: 3, seen: 1 });
    const seen = new Set([lines[0]!]);
    const next = nextUnvisitedLeaf(tree, seen, ['e4', 'e5', 'Nf3', 'Nc6'])!;
    expect(seen.has(leafKey(next))).toBe(false);
    expect(nextUnvisitedLeaf(tree, new Set(lines), [])).toBeNull();
    // wraps around to an earlier unseen line
    const next2 = nextUnvisitedLeaf(tree, new Set([lines[1]!, lines[2]!]), ['e4', 'c5', 'c3'])!;
    expect(leafKey(next2)).toBe(lines[0]);
  });
});
