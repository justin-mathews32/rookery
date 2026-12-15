import type { Opening, Side, TreeNode } from '@/data/types';
import { epdOf, whoMoved } from './parse';

/** Seeded PRNG (mulberry32) so tests and drills can be deterministic. */
export function seededRng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export type Path = readonly string[]; // SAN moves from the root

/** Follow SAN moves from the root. Returns null if the path leaves the tree. */
export function nodeAtPath(root: TreeNode, path: Path): TreeNode | null {
  let n: TreeNode = root;
  for (const san of path) {
    const next = n.children.find((c) => c.san === san);
    if (!next) return null;
    n = next;
  }
  return n;
}

/** Nodes from the root (exclusive) to the node at `path` (inclusive). */
export function nodesAlongPath(root: TreeNode, path: Path): TreeNode[] | null {
  const out: TreeNode[] = [];
  let n: TreeNode = root;
  for (const san of path) {
    const next = n.children.find((c) => c.san === san);
    if (!next) return null;
    out.push(next);
    n = next;
  }
  return out;
}

export function mainLinePath(root: TreeNode): string[] {
  const out: string[] = [];
  let n = root.children[0];
  while (n) {
    out.push(n.san);
    n = n.children[0];
  }
  return out;
}

/** Every root-to-leaf line (as SAN paths). */
export function leafPaths(root: TreeNode): string[][] {
  const out: string[][] = [];
  const rec = (n: TreeNode, path: string[]) => {
    const p = n.san ? [...path, n.san] : path;
    if (n.children.length === 0) out.push(p);
    else for (const c of n.children) rec(c, p);
  };
  rec(root, []);
  return out;
}

export function isUsersMove(ply: number, side: Side): boolean {
  return whoMoved(ply) === side;
}

/** Children the learner may choose from (excludes moves flagged `avoid`). */
export function acceptableUserMoves(node: TreeNode): TreeNode[] {
  return node.children.filter((c) => !c.avoid);
}

/** Weight for choosing an opponent reply: its frequency when known, otherwise equal shares. */
export function replyWeights(children: readonly TreeNode[]): number[] {
  const known = children.some((c) => c.frequency !== undefined && c.frequency > 0);
  if (!known) return children.map(() => 1);
  // Moves without data still get a small chance so every branch can appear.
  return children.map((c) => (c.frequency && c.frequency > 0 ? c.frequency : 0.02));
}

/** Pick an opponent reply weighted by frequency (uniform when there is no data). */
export function pickWeighted(children: readonly TreeNode[], rng: () => number): TreeNode | null {
  if (children.length === 0) return null;
  const w = replyWeights(children);
  const total = w.reduce((a, b) => a + b, 0);
  let r = rng() * total;
  for (let i = 0; i < children.length; i++) {
    r -= w[i]!;
    if (r <= 0) return children[i]!;
  }
  return children[children.length - 1]!;
}

/** Find a node whose position equals `fen` (ignores move counters), searching the whole tree. */
export function findByPosition(root: TreeNode, fen: string): TreeNode | null {
  const target = epdOf(fen);
  let found: TreeNode | null = null;
  const rec = (n: TreeNode) => {
    if (found) return;
    if (epdOf(n.fen) === target) {
      found = n;
      return;
    }
    n.children.forEach(rec);
  };
  rec(root);
  return found;
}

/** Number of lines the learner would need to know (leaf paths), a rough "size" of an opening. */
export function countLines(o: Opening): number {
  return leafPaths(o.tree).length;
}

export function firstMove(o: Opening): string {
  return o.tree.children[0]?.san ?? '';
}
