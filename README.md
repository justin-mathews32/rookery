# Rookery — chess opening trainer

**Live:** https://justin-mathews32.github.io/rookery/ · **Source:** https://github.com/justin-mathews32/rookery

A local-first opening trainer for players rated roughly 500–1000. Learn an opening move by move, drill it from memory with spaced repetition, play it against bots, and review the games. Everything runs in your browser; there is no account and no server, and your progress is stored on your device.

Layout and interaction follow the familiar "chess website" style (dark UI, board with eval bar, player cards, tabbed side panel). The name, artwork, sounds and code are original.

## What is in it

| Screen | What it does |
|---|---|
| **Three sections** | The sidebar has **Learn** (lessons, browse all openings), **Drill** (practice, play a game against the bot, progress) and **Analyze** (reviewed games, a free board, a position explorer). An **Analysis** tab with the engine evaluation, move quality, how often real players choose each reply, and a recommended move is in every section. Look, mode, board colors, piece set, sound and rating range are in one Settings menu. Engine and hint arrows are off by default in Analyze (there is a switch); your own arrows always work. |
| **Explore** | Move both sides on a free board. For any position it shows how often real Lichess players choose each move at your rating (with your own free token), has Stockfish rate the move you play and explain it, recommends the best next move next to the most popular one, tells you when you have left known theory, flags common mistakes you can punish, and lets you save positions for review. |
| **Looks** | Three looks you can switch in Settings, each in light and dark: Midnight Green, Paper & Wood and Clean Minimal. Board colors, 15 piece sets and sounds are adjustable, with a live preview board beside the controls. Right-drag draws orange arrows, right-click (or long-press on a touch screen) marks squares in red. |
| **Learn** | Step through an opening's main line. Every move has a plain-language "why" and a "what to do next". At the opponent's turn you see their likely replies (with frequency bars once popularity data is loaded), a breadcrumb back to any fork, trap alerts you can step through, an optional engine eval, and a summary card at the end of each line. |
| **Drill** | Play your side from memory. The opponent replies at random, weighted by how often real players choose each move. A wrong move is undone, marked with a red X, explained in one line, and you must play the book move. SM-2 spaced repetition schedules every line. Drill a single opening, your whole White or Black repertoire, random positions, traps, or the "Due today" queue. |
| **Play** | Play Stockfish at nine levels (≈400 to max), optionally with a clock (10 min, 5 \| 3, 3 \| 2). Choose an opening and either play the line (the bot answers with book replies and tells you when you leave the book) or start after it. Hints, takebacks, draw offers, resign, premoves while a clock runs. |
| **Review** | Stockfish checks every move and grades it: Brilliant, Great, Best, Excellent, Good, Book, Inaccuracy, Mistake, Miss, Blunder. Accuracy for both sides, a clickable eval graph, key moments, "Show best move" and "Retry". Works for your games and any pasted PGN. |
| **Openings** | 40 hand-written openings (see below), searchable and filterable, plus an Explorer that names any position from a 3,800-entry catalog and lists the named continuations. |
| **Analysis** | A free board with live engine lines, FEN/PGN import and export, a position editor, and a typed-move box. |
| **Progress** | Day streak, drills due, mastery per opening, record against each bot, and the openings where you make the most mistakes. |

## Getting started

You need **Node 22.12 or newer** (24 LTS is recommended) from <https://nodejs.org>.

```bash
npm install
npm run dev        # opens at the URL it prints
```

| Command | What it does |
|---|---|
| `npm run dev` | Development server |
| `npm run build` | Typecheck and build to `dist/` |
| `npm run preview` | Serve the built app |
| `npm test` | Unit tests (Vitest) |
| `npm run test:e2e` | Browser tests (Playwright). First time: `npx playwright install chromium`. Screenshots go to `screenshots/` |
| `npm run lint` / `npm run typecheck` / `npm run format` | Code quality |
| `npm run build:data` | Rebuild the generated data (see below) |

### Optional keys (only for refreshing data)

Copy `.env.example` to `.env` and fill in what you want. The app never calls these services while you use it; only the build scripts do, and each step is skipped with a message if its key is missing.

| Variable | Used for | Get one |
|---|---|---|
| `LICHESS_TOKEN` | Move-frequency data for the "Their options" bars and for weighting drill replies. | Free, no scopes: <https://lichess.org/account/oauth/token> |
| `YOUTUBE_API_KEY` | Fetching the GothamChess upload list so openings show matching videos. | YouTube Data API v3, <https://console.cloud.google.com/apis/credentials> |

Without them everything works: frequency bars are simply hidden (drills pick replies evenly) and each opening shows a "Search GothamChess on YouTube" link instead of videos.

## Data pipeline (`npm run build:data`)

Runs these steps in order; `-- --only=<step>` runs one.

1. **openings** — downloads the Lichess `chess-openings` TSVs and writes `src/data/catalog.json` (name, ECO, UCI line, position). Used by the Explorer and by "Book" detection in Review.
2. **repertoire** — compiles `src/data/repertoire/*.ts` into `src/data/repertoire.json` and **fails the build on any illegal or mistyped move** (every move is replayed with chess.js) or missing annotation.
3. **frequencies** — queries the Lichess Opening Explorer for every position in the trees, one request at a time, caches the answers in `scripts/cache/`, writes `src/data/frequencies.json`, and lists popular replies the trees do not cover. `npm run build:data -- --only=branches` then generates a short Stockfish-checked line for each of those gaps.
4. **videos** — lists every GothamChess upload (channel → uploads playlist; no `search.list`), writes `gotham-videos.json`, and fuzzy-matches titles to openings in `video-matches.json`. Edit `src/data/video-overrides.json` to pin or remove matches by hand.

**Rating band.** Lichess ratings run several hundred points higher than chess.com's at this level, so chess.com 500–1000 is approximated by Lichess Explorer buckets 1000 and 1200 (`scripts/config.ts`). That is an assumption, not a measured conversion.

### Checking chess content against the engine

`npx tsx scripts/lab.ts "e4 e5 Nf3 Nc6" 14` prints the evaluation after every move. `npx tsx scripts/sanity-engine-report.ts` evaluates every node of every opening and flags moves that look wrong. `npx tsx scripts/bot-ladder.ts` plays the bot levels against each other to confirm stronger levels beat weaker ones.

## Writing or editing openings

Openings live in `src/data/repertoire/*.ts` as PGN-style movetext with variations and short annotations:

```
1. e4 {Why this move. | plan: What to do next | arrow: c4f7 red}
1... e5 {Their reply.}
(1... c5 {An alternative reply.} 2. Nf3 {…})
```

See `CLAUDE.md` for the full syntax and rules (a comment on every move, a plan wherever it is your turn, trap ids, the `avoid` flag), then run `npm run build:data -- --only=repertoire && npm test`.

## How the engine and bots work

Stockfish 19 (the 1.7 MB single-threaded "lite" WebAssembly build) runs in a Web Worker behind `EngineService`, which queues commands, parses UCI, supports MultiPV and cancels stale searches, so the interface never blocks. It needs no special server headers, which is why the app can be hosted on GitHub Pages.

Bot levels are a search-depth cap plus sampling among MultiPV candidates (usually a good move, sometimes a natural inferior one), not Stockfish's `UCI_Elo`, which cannot go below 1320 and did not separate levels reliably in testing. The level names show approximate strength ("≈ 800"); they are tuned so each level beats the one below it, not calibrated to any rating list.

Move grading uses the open Lichess win-probability and accuracy formulas. chess.com's exact formulas are proprietary, so accuracy and grades will not match theirs exactly.

## Hosting on GitHub Pages

The app uses relative paths and hash routing, so it works from any sub-path with no configuration. Push to a GitHub repository, enable **Settings → Pages → Source: GitHub Actions**, and `.github/workflows/deploy.yml` builds and publishes it on every push to `main`.

## Licenses and credits

- **Fonts**: Inter, Fraunces and JetBrains Mono (SIL Open Font License 1.1), bundled with the site through Fontsource.

Rookery is **free software under the GNU General Public License v3 or later** (see `LICENSE`).

- It bundles **Stockfish 19** through [stockfish.js](https://github.com/nmrugg/stockfish.js) (GPLv3; license text in `public/engine/Stockfish-Copying.txt`), and **Chessground** (GPL-3.0+). Because of that, **if you distribute or host a copy, you must make the corresponding source available** under the same license. This repository is that source.
- **Opening names:** [lichess-org/chess-openings](https://github.com/lichess-org/chess-openings), CC0.
- **chess.js:** BSD-2-Clause. **Icons:** Lucide (ISC).
- **Piece sets** (from the Lichess `lila` repository; details in `public/pieces/LICENSES.md`): cburnett by Colin M.L. Burnett (GPLv2+), merida by Armando Hernandez Marroquin (GPLv2+), chessnut by Alexis Luengas (Apache 2.0), rhosgfx by RhosGFX (CC0).
- **Sounds** are synthesized by `scripts/make-sounds.ts` and are original (CC0).
- **Videos** belong to GothamChess and are embedded from YouTube (privacy-enhanced mode) only after you click play.
- No chess.com name, logo, piece sets, sounds or other assets are used.

## Project layout

```
src/
  app/ components/ features/   UI (play, learn, drill, review, analysis, openings, progress, settings, videos)
  engine/                      EngineService, UCI parser, bots
  lib/                         pure, tested logic: review grading, SRS, drill runs, repertoire parser, catalog
  data/                        types, repertoire sources, generated JSON
  db/                          IndexedDB (Dexie) schema and repositories
scripts/                       data pipelines and engine tooling
tests/                         unit/ (Vitest) and e2e/ (Playwright)
PLAN.md                        architecture, decisions and per-phase notes
CLAUDE.md                      conventions for working on the code
```
