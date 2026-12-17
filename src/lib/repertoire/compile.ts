import { Chess } from 'chess.js';
import type {
  BranchSource,
  FrequencyData,
  Opening,
  OpeningSource,
  Trap,
  TrapSource,
  TreeNode,
} from '@/data/types';
import { BRANCHES } from '../../data/repertoire/branches';
import { MIDDLEGAME_PLANS } from '../../data/repertoire/middlegame-plans';
import { RepertoireError, START_FEN, epdOf, parseMovetext, walk, whoMoved } from './parse';

export interface Issue {
  openingId: string;
  message: string;
}

export interface CompileResult {
  openings: Opening[];
  traps: Trap[];
  errors: Issue[];
  warnings: Issue[];
}

const MIN_FREQ_GAMES = 50;

/** Graft `extra` (a tree parsed from path + new moves) into `target`. Returns how many new nodes were added. */
function graft(target: TreeNode, extra: TreeNode): number {
  let added = 0;
  for (const c of extra.children) {
    const existing = target.children.find((t) => t.san === c.san);
    if (existing) added += graft(existing, c);
    else {
      target.children.push(c);
      added += 1 + countSubtree(c);
    }
  }
  return added;
}

function countSubtree(n: TreeNode): number {
  return n.children.reduce((s, c) => s + 1 + countSubtree(c), 0);
}

export function compileOpening(src: OpeningSource, branches: readonly BranchSource[] = BRANCHES): Opening {
  const tree = parseMovetext(src.id, src.line);
  for (const b of branches) {
    if (b.id !== src.id) continue;
    const extra = parseMovetext(src.id, `${b.at} ${b.add}`);
    if (graft(tree, extra) === 0)
      throw new RepertoireError(src.id, `branch at "${b.at}" adds nothing new (already in the tree)`);
  }
  return {
    id: src.id,
    name: src.name,
    eco: src.eco,
    side: src.side,
    category: src.category,
    difficulty: src.difficulty,
    tags: src.tags,
    summary: src.summary,
    keyIdeas: src.keyIdeas,
    pawnStructureNote: src.pawnStructureNote,
    commonMistakes: src.commonMistakes,
    middlegamePlan: MIDDLEGAME_PLANS[src.id] ?? '',
    traps: src.traps ?? [],
    aliases: src.aliases ?? [],
    videos: [],
    tree,
  };
}

export function compileTrap(src: TrapSource): Trap {
  const chess = new Chess();
  const sans: string[] = [];
  for (const raw of src.moves
    .replace(/\d+\.+/g, ' ')
    .split(/\s+/)
    .filter(Boolean)) {
    try {
      sans.push(chess.move(raw).san);
    } catch {
      throw new RepertoireError(src.id, `trap: illegal move "${raw}" after ${sans.join(' ')}`);
    }
  }
  return { ...src, moves: sans.join(' ') };
}

/** Structural and content checks. Errors fail the build; warnings are reported. */
export function validateOpening(
  o: Opening,
  knownTraps: ReadonlySet<string>,
): { errors: string[]; warnings: string[] } {
  const errors: string[] = [];
  const warnings: string[] = [];
  const err = (m: string) => errors.push(m);
  const warn = (m: string) => warnings.push(m);

  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(o.id)) err(`id "${o.id}" must be kebab-case`);
  if (!/^[A-E]\d\d$/.test(o.eco)) err(`eco "${o.eco}" is not like C50`);
  if (o.summary.length < 40 || o.summary.length > 420)
    err(`summary length ${o.summary.length} should be 40–420`);
  if (o.keyIdeas.length < 2) err('needs at least 2 keyIdeas');
  if (o.commonMistakes.length < 1) err('needs at least 1 commonMistakes entry');
  if (!o.pawnStructureNote.trim()) err('pawnStructureNote is empty');
  if (o.middlegamePlan.length < 40 || o.middlegamePlan.length > 300)
    err(`middlegamePlan length ${o.middlegamePlan.length} should be 40–300 (add it to middlegame-plans.ts)`);
  if (o.tags.length < 1) err('needs at least one style tag');
  for (const t of o.traps) if (!knownTraps.has(t)) err(`unknown trap "${t}"`);

  const userColor = o.side;
  let leaves = 0;
  let userBranchPoints = 0;
  let oppBranchPoints = 0;
  walk(o.tree, (n, parent) => {
    const where = n.san ? `${n.san} (ply ${n.ply})` : 'root';
    if (n.san === '') {
      if (n.children.length === 0) err('line has no moves');
      return;
    }
    if (n.comment.trim().length < 10) err(`${where}: comment missing or too short`);
    if (n.comment.length > 280) err(`${where}: comment is ${n.comment.length} chars (max 280)`);
    const mover = whoMoved(n.ply);
    const userToMoveNext = mover !== userColor;
    if (userToMoveNext && (n.plan ?? '').trim().length < 10)
      err(`${where}: needs a "plan:" (it is your move next)`);
    if (n.plan && n.plan.length > 280) err(`${where}: plan is ${n.plan.length} chars (max 280)`);
    if (n.trap && !knownTraps.has(n.trap)) err(`${where}: unknown trap "${n.trap}"`);
    if (n.children.length === 0) leaves++;
    if (n.children.length > 1) {
      // Children are moves by the side NOT having just moved: the learner when userToMoveNext.
      if (userToMoveNext) userBranchPoints++;
      else oppBranchPoints++;
    }
    for (const a of n.arrows) {
      if (a.from === a.to) err(`${where}: arrow from and to the same square`);
    }
    void parent;
  });
  if (leaves < 1) err('no leaf lines');
  if (oppBranchPoints < 1) warn("no opponent branch points: add the opponent's common alternatives");
  if (userBranchPoints > 0 && o.tree.children.length === 0) err('inconsistent tree');
  return { errors, warnings };
}

export function compileAll(
  openingSources: readonly OpeningSource[],
  trapSources: readonly TrapSource[],
  branches: readonly BranchSource[] = BRANCHES,
): CompileResult {
  const errors: Issue[] = [];
  const warnings: Issue[] = [];
  const traps: Trap[] = [];
  const openings: Opening[] = [];

  const seenTrap = new Set<string>();
  for (const t of trapSources) {
    if (seenTrap.has(t.id)) errors.push({ openingId: t.id, message: 'duplicate trap id' });
    seenTrap.add(t.id);
    try {
      traps.push(compileTrap(t));
    } catch (e) {
      errors.push({ openingId: t.id, message: e instanceof Error ? e.message : String(e) });
    }
  }
  const trapIds = new Set(traps.map((t) => t.id));

  const seen = new Set<string>();
  for (const s of openingSources) {
    if (seen.has(s.id)) errors.push({ openingId: s.id, message: 'duplicate opening id' });
    seen.add(s.id);
    try {
      const o = compileOpening(s, branches);
      const v = validateOpening(o, trapIds);
      for (const m of v.errors) errors.push({ openingId: s.id, message: m });
      for (const m of v.warnings) warnings.push({ openingId: s.id, message: m });
      openings.push(o);
    } catch (e) {
      errors.push({ openingId: s.id, message: e instanceof Error ? e.message : String(e) });
    }
  }
  for (const t of traps) {
    if (!seen.has(t.openingId))
      errors.push({ openingId: t.id, message: `trap refers to unknown opening "${t.openingId}"` });
  }
  return { openings, traps, errors, warnings };
}

/** Merge Explorer shares into the tree (by parent EPD + SAN). Leaves nodes without data untouched. */
export function applyFrequencies(o: Opening, data: FrequencyData | null): void {
  if (!data) return;
  walk(o.tree, (n, parent) => {
    if (!parent) return;
    const pos = data.positions[epdOf(parent.fen)];
    if (!pos || pos.total < MIN_FREQ_GAMES) return;
    const m = pos.moves.find((x) => x.san === n.san);
    if (m) {
      n.frequency = Math.round(m.share * 1000) / 1000;
      n.frequencyGames = m.games;
    } else {
      n.frequency = 0;
      n.frequencyGames = 0;
    }
  });
}

/** Positions (parent of each node) the frequency script needs to query. */
export function positionsToQuery(openings: readonly Opening[]): Map<string, string> {
  const out = new Map<string, string>(); // epd -> fen
  for (const o of openings) {
    walk(o.tree, (n) => {
      if (n.children.length > 0) out.set(epdOf(n.fen), n.fen);
    });
  }
  return out;
}

export function leafLines(root: TreeNode): TreeNode[][] {
  const out: TreeNode[][] = [];
  const rec = (n: TreeNode, path: TreeNode[]) => {
    const p = n.san ? [...path, n] : path;
    if (n.children.length === 0) out.push(p);
    else for (const c of n.children) rec(c, p);
  };
  rec(root, []);
  return out;
}

export { START_FEN };
