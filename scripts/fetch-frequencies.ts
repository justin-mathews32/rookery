// Fetches move frequencies from the Lichess Opening Explorer (rating bands in scripts/config.ts)
// for every position in the curated trees, and writes src/data/frequencies.json.
// Needs LICHESS_TOKEN in .env (the Explorer returns 401 without one). Without it this step is skipped.
// The app never calls the API at runtime; it only reads the generated JSON.
// Usage: npx tsx scripts/fetch-frequencies.ts [--limit=N]
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import type { FrequencyData } from '../src/data/types';
import { OPENING_SOURCES, TRAP_SOURCES } from '../src/data/repertoire/index';
import { compileAll, positionsToQuery } from '../src/lib/repertoire/compile';
import { parseExplorerResponse } from '../src/lib/repertoire/frequencies';
import { walk, whoMoved, epdOf } from '../src/lib/repertoire/parse';
import { CACHE_DIR, DATA_DIR, EXPLORER_RATINGS, EXPLORER_SPEEDS } from './config';
import { loadEnv } from './env';

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const limitArg = process.argv.find((a) => a.startsWith('--limit='))?.split('=')[1];

async function main() {
  const token = loadEnv().LICHESS_TOKEN;
  if (!token) {
    console.log('fetch-frequencies: LICHESS_TOKEN not set in .env — skipping. Frequency bars stay hidden in the app.');
    console.log('  Get a free token (no scopes) at https://lichess.org/account/oauth/token and put it in .env.');
    return;
  }
  const { openings, errors } = compileAll(OPENING_SOURCES, TRAP_SOURCES);
  if (errors.length) throw new Error('Repertoire has errors; run build-repertoire first.');

  mkdirSync(CACHE_DIR, { recursive: true });
  const cachePath = join(CACHE_DIR, 'explorer.json');
  const cache: Record<string, ReturnType<typeof parseExplorerResponse>> = existsSync(cachePath)
    ? JSON.parse(readFileSync(cachePath, 'utf8'))
    : {};
  const bandKey = `${EXPLORER_RATINGS.join(',')}|${EXPLORER_SPEEDS.join(',')}`;

  const positions = [...positionsToQuery(openings)];
  const todo = limitArg ? positions.slice(0, Number(limitArg)) : positions;
  console.log(`${todo.length} positions (${Object.keys(cache).length} cached)`);

  let fetched = 0;
  for (const [epd, fen] of todo) {
    const key = `${bandKey}|${epd}`;
    if (cache[key]) continue;
    const url =
      'https://explorer.lichess.ovh/lichess?' +
      new URLSearchParams({
        variant: 'standard',
        speeds: EXPLORER_SPEEDS.join(','),
        ratings: EXPLORER_RATINGS.join(','),
        moves: '12',
        topGames: '0',
        recentGames: '0',
        fen,
      });
    for (let attempt = 0; ; attempt++) {
      const res = await fetch(url, { headers: { Authorization: `Bearer ${token}`, 'User-Agent': 'opening-trainer-build-script' } });
      if (res.status === 429) {
        console.log('  rate limited, waiting 65s…');
        await sleep(65_000);
        continue;
      }
      if (res.status === 401) throw new Error('Lichess rejected the token (401). Check LICHESS_TOKEN in .env.');
      if (!res.ok) {
        if (attempt < 2) {
          await sleep(2000);
          continue;
        }
        throw new Error(`HTTP ${res.status} for ${epd}`);
      }
      cache[key] = parseExplorerResponse(await res.json());
      break;
    }
    fetched++;
    if (fetched % 25 === 0) {
      writeFileSync(cachePath, JSON.stringify(cache));
      console.log(`  ${fetched}/${todo.length - 0}`);
    }
    await sleep(1100); // one request at a time, politely
  }
  writeFileSync(cachePath, JSON.stringify(cache));

  const data: FrequencyData = {
    generatedAt: new Date().toISOString(),
    source: 'lichess-explorer',
    ratings: EXPLORER_RATINGS,
    speeds: EXPLORER_SPEEDS,
    positions: {},
  };
  for (const [epd] of positions) {
    const c = cache[`${bandKey}|${epd}`];
    if (c) data.positions[epd] = c;
  }
  writeFileSync(join(DATA_DIR, 'frequencies.json'), JSON.stringify(data));
  console.log(`frequencies.json: ${Object.keys(data.positions).length} positions`);

  // Report popular replies the curated trees do not cover.
  let missing = 0;
  for (const o of openings) {
    walk(o.tree, (n) => {
      if (n.children.length === 0) return;
      const opponentMoves = whoMoved(n.ply + 1) !== o.side;
      if (!opponentMoves) return;
      const pos = data.positions[epdOf(n.fen)];
      if (!pos || pos.total < 50) return;
      for (const m of pos.moves) {
        if (m.share > 0.1 && !n.children.some((c) => c.san === m.san)) {
          missing++;
          console.log(`MISSING [${o.id}] after ${n.san || 'start'} (ply ${n.ply}): ${m.san} is played ${(m.share * 100).toFixed(0)}% of the time`);
        }
      }
    });
  }
  console.log(missing ? `${missing} popular reply(ies) missing from the trees.` : 'All popular replies are covered.');
}

main().catch((e) => {
  console.error(e instanceof Error ? e.message : e);
  process.exit(1);
});
