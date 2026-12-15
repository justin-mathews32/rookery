// Compiles src/data/repertoire/*.ts into src/data/repertoire.json and FAILS on any illegal move or
// content problem. Frequencies from src/data/frequencies.json are merged in when present.
// Usage: npx tsx scripts/build-repertoire.ts
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import type { FrequencyData } from '../src/data/types';
import { OPENING_SOURCES, TRAP_SOURCES } from '../src/data/repertoire/index';
import { applyFrequencies, compileAll } from '../src/lib/repertoire/compile';
import { countNodes } from '../src/lib/repertoire/parse';
import { DATA_DIR } from './config';

const { openings, traps, errors, warnings } = compileAll(OPENING_SOURCES, TRAP_SOURCES);

for (const w of warnings) console.warn(`warning [${w.openingId}] ${w.message}`);
if (errors.length) {
  console.error(`\n${errors.length} error(s):`);
  for (const e of errors) console.error(`  ✗ ${e.message.startsWith('[') ? e.message : `[${e.openingId}] ${e.message}`}`);
  process.exit(1);
}

const freqPath = join(DATA_DIR, 'frequencies.json');
const freq: FrequencyData | null = existsSync(freqPath) ? (JSON.parse(readFileSync(freqPath, 'utf8')) as FrequencyData) : null;
for (const o of openings) applyFrequencies(o, freq);

writeFileSync(join(DATA_DIR, 'repertoire.json'), JSON.stringify({ openings, traps }));
const nodes = openings.reduce((n, o) => n + countNodes(o.tree), 0);
console.log(`repertoire.json: ${openings.length} openings, ${traps.length} traps, ${nodes} moves${freq ? ' (with frequencies)' : ' (no frequency data yet)'}`);
