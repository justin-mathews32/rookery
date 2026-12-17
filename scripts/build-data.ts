// Rebuilds all generated data. Steps that need credentials are skipped with a message when they are missing.
// Usage: npm run build:data [-- --only=openings|repertoire|frequencies|videos|branches]
// `branches` (Stockfish-generated lines for uncovered opponent replies) only runs when asked for, then run `--only=repertoire`.
import { spawnSync } from 'node:child_process';
import { join } from 'node:path';
import { ROOT } from './config';

const only = process.argv.find((a) => a.startsWith('--only='))?.split('=')[1];
const steps: { name: string; file: string; args?: string[]; manual?: boolean }[] = [
  { name: 'openings', file: 'build-openings.ts' },
  { name: 'repertoire', file: 'build-repertoire.ts' },
  { name: 'frequencies', file: 'fetch-frequencies.ts' },
  { name: 'videos', file: 'fetch-gotham-videos.ts' },
  { name: 'repertoire', file: 'build-repertoire.ts' }, // again, to merge frequencies and videos
  { name: 'branches', file: 'gen-branches.ts', manual: true },
];

for (const s of steps) {
  if (only ? s.name !== only : s.manual) continue;
  console.log(`\n▶ ${s.name}`);
  const r = spawnSync(
    process.execPath,
    ['--import', 'tsx', join(ROOT, 'scripts', s.file), ...(s.args ?? [])],
    {
      stdio: 'inherit',
      cwd: ROOT,
    },
  );
  if (r.status !== 0) {
    console.error(`✗ ${s.name} failed`);
    process.exit(r.status ?? 1);
  }
}
console.log('\nDone.');
