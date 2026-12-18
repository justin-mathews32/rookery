import type { Opening, Side, TreeNode } from '@/data/types';
import { whoMoved } from './parse';
import { leafPaths, nodeAtPath, nodesAlongPath } from './tree';

export interface NextStep {
  /** Who plays the next move from this node. */
  mover: 'user' | 'opponent';
  options: TreeNode[];
}

/** What can happen next from `node`, for an opening where the learner plays `side`. null at the end of a line. */
export function nextStep(node: TreeNode, side: Side): NextStep | null {
  if (node.children.length === 0) return null;
  const mover = whoMoved(node.ply + 1) === side ? 'user' : 'opponent';
  return { mover, options: node.children };
}

export const leafKey = (path: readonly string[]): string => path.join(' ');

/** Paths where the line forks (more than one continuation), as indexes into `path` (0 = before the first move). */
export function branchPointIndexes(root: TreeNode, path: readonly string[]): number[] {
  const out: number[] = [];
  let n: TreeNode = root;
  for (let i = 0; i <= path.length; i++) {
    if (n.children.length > 1) out.push(i);
    const san = path[i];
    if (san === undefined) break;
    const next = n.children.find((c) => c.san === san);
    if (!next) break;
    n = next;
  }
  return out;
}

/** The next line (leaf path) the learner has not seen yet, searching after `current` first. */
export function nextUnvisitedLeaf(root: TreeNode, visited: ReadonlySet<string>, current: readonly string[]): string[] | null {
  const leaves = leafPaths(root);
  const unseen = leaves.filter((l) => !visited.has(leafKey(l)));
  if (unseen.length === 0) return null;
  const here = leafKey(current);
  const after = unseen.find((l) => leafKey(l) > here);
  return after ?? unseen[0] ?? null;
}

export interface LessonProgress {
  total: number;
  seen: number;
}

export function lessonProgress(o: Opening, visited: ReadonlySet<string>): LessonProgress {
  const leaves = leafPaths(o.tree);
  return { total: leaves.length, seen: leaves.filter((l) => visited.has(leafKey(l))).length };
}

/** Moves of the line to show in the breadcrumb: each with whether it forks and who played it. */
export function breadcrumb(o: Opening, path: readonly string[]): { san: string; ply: number; fork: boolean; path: string[] }[] {
  const out: { san: string; ply: number; fork: boolean; path: string[] }[] = [];
  const forks = new Set(branchPointIndexes(o.tree, path));
  path.forEach((san, i) => {
    const node = nodeAtPath(o.tree, path.slice(0, i + 1));
    out.push({ san, ply: node?.ply ?? i + 1, fork: forks.has(i + 1), path: path.slice(0, i + 1) });
  });
  return out;
}

/** The shared start of two lines: where they fork. */
export function commonPrefix(a: readonly string[], b: readonly string[]): string[] {
  const out: string[] = [];
  for (let i = 0; i < Math.min(a.length, b.length) && a[i] === b[i]; i++) out.push(a[i]!);
  return out;
}

/**
 * The full line to practice when the learner is at `from`: the moves so far, continued along the first
 * recommended (non-`avoid`) reply to the end. If `from` is not a valid book path, or goes through a move
 * to avoid, it starts again from the beginning. Every move is a real node of the tree.
 */
export function practiceLine(root: TreeNode, from: readonly string[]): string[] {
  const nodes = nodesAlongPath(root, from);
  let path = nodes && !nodes.some((n) => n.avoid) ? [...from] : [];
  let n = nodeAtPath(root, path);
  while (n) {
    const next: TreeNode | undefined = n.children.find((c) => !c.avoid);
    if (!next) break;
    path = [...path, next.san];
    n = next;
  }
  return path;
}
