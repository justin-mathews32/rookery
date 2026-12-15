// Downloads the Lichess chess-openings dataset (CC0) and writes src/data/catalog.json.
// Usage: npx tsx scripts/build-openings.ts [--offline]
import { Chess } from 'chess.js';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import type { CatalogEntry } from '../src/data/types';
import { CACHE_DIR, DATA_DIR, OPENINGS_BASE, OPENINGS_REF } from './config';

const FILES = ['a', 'b', 'c', 'd', 'e'];

async function loadTsv(letter: string, offline: boolean): Promise<string> {
  const dir = join(CACHE_DIR, 'lichess-openings');
  mkdirSync(dir, { recursive: true });
  const cached = join(dir, `${letter}.tsv`);
  if (offline || (existsSync(cached) && process.argv.includes('--use-cache'))) {
    if (!existsSync(cached)) throw new Error(`--offline needs ${cached}`);
    return readFileSync(cached, 'utf8');
  }
  const res = await fetch(`${OPENINGS_BASE}/${letter}.tsv`);
  if (!res.ok) throw new Error(`Failed to download ${letter}.tsv: HTTP ${res.status}`);
  const text = await res.text();
  writeFileSync(cached, text);
  return text;
}

export function parseCatalog(tsvs: string[]): { entries: CatalogEntry[]; skipped: string[] } {
  const entries: CatalogEntry[] = [];
  const skipped: string[] = [];
  for (const tsv of tsvs) {
    const lines = tsv.split('\n').map((l) => l.replace(/\r$/, ''));
    for (const line of lines.slice(1)) {
      if (!line.trim()) continue;
      const [eco, name, pgn] = line.split('\t');
      if (!eco || !name || !pgn) {
        skipped.push(line);
        continue;
      }
      const chess = new Chess();
      const uci: string[] = [];
      try {
        for (const tok of pgn.replace(/\d+\.+/g, ' ').split(/\s+/).filter(Boolean)) {
          const m = chess.move(tok);
          uci.push(m.from + m.to + (m.promotion ?? ''));
        }
      } catch {
        skipped.push(`${eco} ${name}: illegal PGN "${pgn}"`);
        continue;
      }
      entries.push({ eco, name, pgn, uci: uci.join(' '), epd: chess.fen().split(' ').slice(0, 4).join(' '), ply: uci.length });
    }
  }
  entries.sort((a, b) => a.eco.localeCompare(b.eco) || a.ply - b.ply || a.name.localeCompare(b.name));
  return { entries, skipped };
}

async function main() {
  const offline = process.argv.includes('--offline');
  const tsvs = await Promise.all(FILES.map((f) => loadTsv(f, offline)));
  const { entries, skipped } = parseCatalog(tsvs);
  if (skipped.length) {
    console.error(`Skipped ${skipped.length} rows:\n${skipped.slice(0, 10).join('\n')}`);
    if (skipped.length > 5) throw new Error('Too many unparseable rows; refusing to write catalog.json');
  }
  mkdirSync(DATA_DIR, { recursive: true });
  writeFileSync(join(DATA_DIR, 'catalog.json'), JSON.stringify({ source: `lichess-org/chess-openings@${OPENINGS_REF}`, license: 'CC0-1.0', entries }));
  console.log(`catalog.json: ${entries.length} openings`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
