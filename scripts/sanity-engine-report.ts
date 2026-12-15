// Report-only: evaluates every node of the curated trees with the engine and flags moves that
// look wrong. It never fails the build. Usage:
//   npx tsx scripts/sanity-engine-report.ts [--only=id,id] [--depth=12] [--all]
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { compileAll } from '../src/lib/repertoire/compile';
import { walk, whoMoved } from '../src/lib/repertoire/parse';
import { OPENING_SOURCES, TRAP_SOURCES } from '../src/data/repertoire/index';
import { CACHE_DIR } from './config';
import { NodeEngine, fmtEval, type NodeEval } from './engine-node';

const arg = (name: string) => process.argv.find((a) => a.startsWith(`--${name}=`))?.split('=')[1];
const only = arg('only')?.split(',');
const depth = Number(arg('depth') ?? 12);
const showAll = process.argv.includes('--all');

const cachePath = join(CACHE_DIR, `eval-cache-d${depth}.json`);
mkdirSync(CACHE_DIR, { recursive: true });
const cache: Record<string, NodeEval> = existsSync(cachePath) ? JSON.parse(readFileSync(cachePath, 'utf8')) : {};

// Gambits give up material on purpose; allow bigger drops there.
const INTENTIONAL = new Set(['danish-gambit', 'evans-gambit', 'kings-gambit', 'vienna-gambit', 'fried-liver-attack', 'englund-gambit', 'halloween-gambit-defense', 'jerome-gambit-defense', 'stafford-gambit-defense', 'englund-gambit-defense']);

async function main() {
  const { openings, traps, errors } = compileAll(OPENING_SOURCES, TRAP_SOURCES);
  if (errors.length) {
    console.error('Compile errors (fix these first):');
    for (const e of errors) console.error(' -', e.message);
    process.exit(1);
  }
  const eng = new NodeEngine();
  const get = async (fen: string) => {
    const key = fen.split(' ').slice(0, 4).join(' ');
    return (cache[key] ??= await eng.eval(fen, depth));
  };
  let flagged = 0;
  for (const o of openings) {
    if (only && !only.includes(o.id)) continue;
    console.log(`\n== ${o.id} (${o.side})`);
    const rootEval = await get(o.tree.fen);
    const evals = new Map<string, NodeEval>([[o.tree.fen, rootEval]]);
    const queue: { n: (typeof o.tree); parent: (typeof o.tree) | null; path: string }[] = [];
    walk(o.tree, (n, parent) => queue.push({ n, parent, path: '' }));
    for (const { n, parent } of queue) {
      if (!parent) continue;
      const e = await get(n.fen);
      evals.set(n.fen, e);
      const pe = evals.get(parent.fen) ?? (await get(parent.fen));
      const mover = whoMoved(n.ply);
      const sign = mover === 'white' ? 1 : -1;
      const drop = (pe.cp - e.cp) * sign; // centipawns the mover lost relative to the engine's view of the parent
      const mine = mover === o.side;
      const limit = INTENTIONAL.has(o.id) ? 200 : mine ? 90 : 160;
      const bad = drop > limit;
      if (bad) flagged++;
      if (bad || showAll) {
        console.log(`${bad ? '!!' : '  '} ${String(n.ply).padStart(2)} ${mover[0]} ${n.san.padEnd(7)} eval ${fmtEval(e).padStart(7)} (drop ${String(Math.round(drop)).padStart(4)})${mine ? '  [yours]' : '  [theirs]'}`);
      }
    }
    writeFileSync(cachePath, JSON.stringify(cache));
  }
  for (const t of traps) {
    if (only && !only.includes(t.id)) continue;
    const { Chess } = await import('chess.js');
    const c = new Chess();
    const evs: string[] = [];
    for (const san of t.moves.split(' ')) {
      c.move(san);
      const e = await get(c.fen());
      evs.push(`${san} ${fmtEval(e)}`);
    }
    console.log(`\n== trap ${t.id}: ${evs.join(' | ')}`);
    writeFileSync(cachePath, JSON.stringify(cache));
  }
  eng.dispose();
  console.log(`\n${flagged} flagged node(s). (Report only; review each one.)`);
  process.exit(0);
}
main();
