// Copies the Stockfish.js lite single-threaded build (and its GPL license) into public/engine.
// Runs on postinstall; safe to run repeatedly. The full 94 MB builds are never copied.
import { copyFileSync, existsSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const src = join(root, 'node_modules', 'stockfish');
const dst = join(root, 'public', 'engine');
if (!existsSync(src)) process.exit(0);
mkdirSync(dst, { recursive: true });
const files = [
  ['bin/stockfish-19-lite-single.js', 'stockfish-lite-single.js'],
  ['bin/stockfish-19-lite-single.wasm', 'stockfish-lite-single.wasm'],
  ['Copying.txt', 'Stockfish-Copying.txt'],
];
for (const [from, to] of files) {
  const f = join(src, from);
  if (existsSync(f)) copyFileSync(f, join(dst, to));
}
