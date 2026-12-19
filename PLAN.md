# PLAN.md — Rookery

A local-first chess opening trainer for 500–1000 rated players. Learn → Drill → Play → Review, with a chess.com-style layout and feel (layout and interaction only; no chess.com name, assets or code).

> Status: **all nine phases are built and verified.** See the per-phase notes below ("Deviations / notes found while building") for what changed from this plan and why.

---

## 0. What I verified before planning (and what it changed)

Checked on 2026-12-15 against the npm registry, GitHub and the live APIs.

| Item | Finding | Effect on the plan |
|---|---|---|
| Node.js | **Not installed** on this Mac (no Node, npm, brew). Vite 8 needs Node ≥ 20.19 / 22.12; Vitest 5 needs ≥ 22.12 / 24 / 26. | I'll use a throwaway Node in my scratchpad to build and test (same as the cookbook project). **You need Node 22.12+ (24 LTS recommended) from nodejs.org to run `npm run dev` yourself.** |
| TypeScript | Latest is 7.0.2, but `typescript-eslint` 8.76 only supports `<6.1.0`. | **Pin TypeScript to the newest 6.0.x** (exact version confirmed at scaffold). Revisit when typescript-eslint catches up. |
| Lichess Opening Explorer | `explorer.lichess.ovh` returns **401 without a token** (the prompt said to check this). | Frequency script needs `LICHESS_TOKEN` in `.env` (free personal API token, no scopes). **I need this from you before the frequency step in Phase 3.** Until then the app works with frequencies absent (see §6.3), never invented. |
| Stockfish | `stockfish@19.0.2`, GPL-3.0. Ships `lite-single` (1.7 MB, no threads, no COOP/COEP), `lite` (threads), `single` (94 MB), full (94 MB), asm.js. | Default = `stockfish-19-lite-single.{js,wasm}`. The prompt calls this "lite"; in this package the threaded one is called `lite`, so naming differs and I'll follow the package. |
| chess-openings dataset | `a.tsv`–`e.tsv` on `master`, columns `eco, name, pgn` (CC0). `dist/` (with `uci`, `epd`) is *not* in the repo; it is built with Python. | Parse the `pgn` column with chess.js and derive the EPD myself. No Python dependency. |
| Board library | `react-chessboard` 5.12 (MIT) vs `@lichess-org/chessground` 10.5 (GPL-3.0+). | **Chessground** — see D2. |
| Piece set | Lichess `cburnett` = Colin M.L. Burnett, GPLv2+ (per lila COPYING.md). | OK to ship with attribution; app is GPL-3.0-or-later anyway (D3). Re-confirm license text at copy time. |
| Playwright | 1.66; downloads ~300 MB of browsers to `~/Library/Caches/ms-playwright`. | Needed for smoke tests and screenshots. One-time download. |

### Deviations / notes found while building
- **Phase 1**: TS 6 deprecates `baseUrl`; path aliases use `./`-relative `paths` only. Engine files are copied from `node_modules/stockfish` by `scripts/copy-engine.mjs` (postinstall) and renamed `stockfish-lite-single.{js,wasm}` (the worker finds the `.wasm` next to its own `.js` URL). Settings: localStorage is authoritative, IndexedDB is the backup (avoids a write race on quick reloads). Ref-writes during render are forbidden by `eslint-plugin-react-hooks` 7, so Board syncs refs in effects.
- **Phase 2**: Verified against the real build: Stockfish 19 Lite, `UCI_Elo` min **1320** max 3190, `Skill Level` 0–20, `Threads` max 1, `UCI_ShowWDL` available. The npm package's Node entry uses `processCommand()`, but the browser worker uses plain `postMessage` strings. `EngineService` keeps only the newest waiting search (older waiters resolve as canceled); a new `go` is only sent after the previous `bestmove`.
- **Phase 3**: The repertoire is authored as TypeScript files (`src/data/repertoire/*.ts`, one `line` string of PGN-style movetext per opening with `{ why | plan: … | arrow: … | trap: … | avoid }` annotations) instead of a separate `.rep` DSL; same validation, better typing. 40 openings, 9 traps, ~1,170 moves. **Every line was run through Stockfish** (`scripts/sanity-engine-report.ts`); several of my first drafts were wrong (e.g. Scholar's Mate `5.Qb3?` actually loses a queen to `5...Nd4!`; the Englund "trap" is White's `6.Bc3?`) and were corrected. Frequencies: the Lichess Explorer needs a token (401 without), so `frequencies.json` does not exist yet and the UI shows no percentages; the Masters endpoint works without a token but is the wrong rating band, so it is deliberately not used. New schema field `avoid` marks playable-but-wrong moves (Drill rejects them). Opening-name data: 3,865 entries from lichess-org/chess-openings.
- **Phase 4**: Learn is view-only on the board (moves are made with buttons, options and keys) so the learner can't wander off the lesson; free play lives in Analysis and Openings. Added Dexie v2 (`lessonProgress`, `activity`). "Next line" lands on the fork where the next unseen line diverges. Every opening now carries a hand-written `middlegamePlan` (in `middlegame-plans.ts`, validated). Scripts that run under `tsx` must import runtime code with relative paths (the `@/` alias only works under Vite/Vitest/tsc).
- **Phase 5**: A "line" is a leaf path; due-queue lines follow their exact line (alternative good moves are rejected with an explanation), while opening/repertoire drills random-walk the tree with opponent replies weighted by frequency (uniform until frequency data exists). Grades: 5 perfect, 3 for one mistake or one hint, 2/1 for more, 0 for giving up. Mastery = interval/21 days per line. Chessground ignores later updates to a `Map` passed in `set()`, so custom square highlights (the red X) use one stable Map plus `redrawAll()`. Dexie v3 adds `srsCards`, `drillSessions`, `mistakes`; v4 adds `games`. Browser tests that play whole lines are slow: never edit files while Playwright runs (Vite reloads the page).
- **Phase 6**: Bot levels are search-depth caps plus MultiPV sampling, NOT `UCI_Elo`. My first design used `UCI_Elo` for the 1500+ levels and the ladder test (`scripts/bot-ladder.ts`) showed it did not separate levels at short time limits (1500 lost to a depth-6 sampled bot; 1800 lost to 1500). After retuning, 10-game pairings gave: 600>400 90%, 800>600 100%, 1000>800 85%, 1200>1000 90%, 1500>1200 85%, 1800>1500 90%, 2200>1800 80%, Max vs 2200 50% (engine games at that depth are mostly drawn; both are far above the target range). Labels are approximate. Premoves use Chessground's built-in premove (only enabled when a clock is running). Draw offers: the bot accepts when it is not better, more readily late in the game or at weaker levels.
- **Phase 7**: All grading lives in `src/lib/review/classify.ts` (thresholds are the exported `T` constants) and `accuracy.ts`; both are unit-tested with hand-built fixtures. A move not among the engine's top 2 lines is graded against the next position's evaluation; a move that is among them is graded at the same depth. Brilliant = sound sacrifice (net material given up in the engine's own continuation >= 2) that is best/near-best, when you were below 85% and end above 35%. Great = best move with a >= 15-point gap to second best. Miss = opponent just lost >= 10 points and you gained back less than you could have (only replaces Good/Inaccuracy/Mistake). Book = position is in the Lichess catalog and every earlier move was too. Analysis runs MultiPV 2 per position in a dedicated engine; results are cached in Dexie (`reviews`, v5). Retry accepts a move that matches the best or second-best line when that line is within 5 win-% of the best. Games from Play, Analysis, or a pasted PGN can all be reviewed.
- **Phase 8**: Videos are resolved at runtime from three JSON files (`gotham-videos.json` = API output, `video-matches.json` = fuzzy title matches, `video-overrides.json` = hand pins/removals), so the committed repertoire never contains a video id and the opening `videos` field is an unused placeholder. Unknown or malformed ids are dropped in `resolveVideos` and in `VideoCard`, so a typo cannot create an embed. The fetch script uses `channels.list` -> uploads playlist -> `playlistItems.list` only (no `search.list`). With no key it skips cleanly and every opening shows the "Search GothamChess on YouTube" link. Browser tests inject fixture videos by intercepting the JSON modules; the fixture ids exist only in tests. Thumbnails are plain images from YouTube's CDN; the player (youtube-nocookie) loads only after a click.
- **Phase 9**: Accessibility checks are automated where possible: `tests/unit/contrast.test.ts` computes WCAG ratios for the real color tokens (this found that `text-danger` failed AA at 3.95:1, so error text now uses `danger-text`, and badge glyphs pick dark or white by contrast); Playwright sweeps every route at 390/768/1024/1440px for horizontal overflow, checks that every control has an accessible name, and tests the skip link and focus rings. Chessground itself is not keyboard-operable, so Analysis and Play have a typed-move box and Play/Drill announce moves through an `aria-live` region (Drill has no typed-move box: its wrong-answer flow runs through board moves). Not done: a screen-reader pass with real assistive technology, and an automated axe run (it would add a dependency beyond the agreed stack). Deploy: `.github/workflows/deploy.yml` builds and publishes to Pages; relative asset paths and hash routing mean no base-path setting is needed.
- **Hosting**: Live at https://justin-mathews32.github.io/rookery/ (GitHub Pages, deployed by `.github/workflows/deploy.yml` on every push to `main`). Before the repo was made public, history was rewritten once so every commit uses the GitHub no-reply address instead of a personal email (tree hash verified identical). The first deploy exposed a production-only bug (piece images 404 because relative URLs in CSS variables resolve against `dist/assets/`); fixed with absolute URLs and a regression test run in both dev and preview modes.

---

## 1. Decisions (ADR-lite)

| # | Decision | Why |
|---|---|---|
| D1 | Vite 8 + React 19 + TypeScript 6 (strict) + Tailwind 4 (`@tailwindcss/vite`, CSS-first `@theme` tokens) + Zustand 5 + chess.js 1.4 + Dexie 4 + Vitest 5 + Playwright. Versions are exact-pinned after the scaffold install. | Current stable at planning time; the prompt's stack. |
| D2 | **Board = Chessground**, wrapped in one React component `<Board>`. | Built-in: drag + click-to-move, legal-move dots, capture rings, last-move + check highlighting, 150–200 ms animation, right-click arrows/circles, premoves, coordinates, and it is what makes Lichess feel native. `react-chessboard` v5 would need custom work for several of these. Cost: it is imperative (not declarative), so the wrapper owns one `Api` instance and syncs it from props. Promotion picker is mine (Chessground has none). |
| D3 | **The app is licensed GPL-3.0-or-later.** | Stockfish (GPLv3), Chessground (GPL-3.0+), and cburnett pieces (GPLv2+) already require it. README states that distributing the build requires source availability. |
| D4 | Persistence = **Dexie** (IndexedDB). Settings are also mirrored to `localStorage` so the theme applies before first paint. | Typed tables and indexes (SRS due-date queries) are easier in Dexie than idb-keyval. |
| D5 | Routing = **react-router-dom 7 with `HashRouter`**. | GitHub Pages has no SPA fallback; hash routes need no server config. *This is a dependency beyond the listed stack; veto it and I'll hand-roll a tiny hash router.* |
| D6 | Icons = **lucide-react** (ISC). Mini boards are drawn by my own small SVG component (no extra library). | Consistent icon set; ~tree-shaken. *Also beyond the listed stack; easy to drop.* |
| D7 | Engine: **single-threaded lite NNUE in a module-less Web Worker** (the `.js` file *is* the worker). Optional "Strong engine" setting: full-single (94 MB) loaded locally only, never deployed (GitHub Pages file limit is 100 MB and the download is too heavy); multi-thread lite only when `crossOriginIsolated`. | Matches the prompt. Caveat: COOP/COEP headers (needed for threads) would also block cross-origin YouTube iframes, so the dev server only sends them behind `VITE_ISOLATED=1`, and video embeds fall back to "Open on YouTube" links when isolated. |
| D8 | Generated data (`openings.json`, `frequencies.json`, `gotham-videos.json`) is **committed**; `.env` and raw API caches with tokens are not. | `npm run dev` and the Pages build work with no API keys. `npm run build:data` refreshes. |
| D9 | No runtime network calls except loading YouTube iframes on click (youtube-nocookie). Lichess and YouTube APIs are called only from `scripts/`. | Prompt guardrail. Embeds load only after a click on the thumbnail (privacy + performance). |
| D10 | Mini-boards, move list, eval bar etc. are all fed by one `Position` model: `{ fen, san, from, to, ply }[]` derived from chess.js, so Learn, Drill, Play, Review and Analysis share the same board column. | Avoids five slightly different board implementations. |
| D11 | I commit after each phase to a local git repo (`git init` in phase 1, branch `main`). **I will not push anywhere** without you asking. Git identity is already configured on this machine. | Guardrail: outward-facing actions need approval. |

---

## 2. Architecture

```
┌────────────── React UI (features/*) ──────────────┐
│  AppShell ─ Sidebar │ BoardColumn │ RightPanel     │
└────────┬───────────────────┬───────────────────────┘
         │ Zustand stores    │ hooks
   ┌─────▼──────┐     ┌──────▼────────┐    ┌─────────────┐
   │ gameStore  │     │ useEngine()   │    │ db (Dexie)  │
   │ settings   │     └──────┬────────┘    │ progress,   │
   │ learn/drill│            │             │ games, srs  │
   └────────────┘     ┌──────▼────────┐    └─────────────┘
                      │ EngineService │  (main thread, typed, queue)
                      └──────┬────────┘
                             │ postMessage (UCI strings)
                      ┌──────▼────────┐
                      │ stockfish.js  │  Web Worker + WASM
                      └───────────────┘
```

Core rules:
- **Pure logic is framework-free and unit-tested**: `src/lib/` (classifier, accuracy, srs, tree, bots, pgn helpers). No React or DOM imports there.
- **One chess.js instance per "game session"**, owned by a store; the board gets `fen`, `lastMove`, `check`, `dests` (legal moves map) as props.
- **Engine never touches the UI thread**: the worker does the search; `EngineService` parses and throttles `info` lines (≤ 10 UI updates/s) with `requestAnimationFrame` batching.

### 2.1 EngineService (typed, queued, cancelable)

```ts
interface SearchRequest {
  id: number; fen: string; multiPv: number;
  limit: { depth?: number; movetime?: number; nodes?: number };
  options?: Partial<EngineOptions>;          // Skill Level, UCI_Elo, ...
  onInfo?: (lines: PvLine[]) => void;        // throttled
}
interface SearchResult { id: number; bestMove: string; ponder?: string; lines: PvLine[]; canceled: boolean }
interface PvLine { multipv: number; depth: number; score: {kind:'cp'|'mate', value:number}; pv: string[]; nodes?: number; nps?: number }

class EngineService {
  init(): Promise<EngineInfo>;               // loads worker, sends uci/isready, reads option ranges
  search(req: SearchRequest): Promise<SearchResult>;  // queued, one at a time
  cancel(id?: number): void;                 // sends `stop`, resolves current search as canceled
  setOptions(o: Partial<EngineOptions>): void;
  newGame(): void;                           // ucinewgame + isready
  dispose(): void;
}
```
- **Command queue**: every request waits for `readyok` after `stop`, so a stale search can never write results into a newer one (`bestmove` is matched to the active request id).
- **Parser**: `info depth … multipv … score cp|mate … pv …` and `bestmove … ponder …`. Scores are normalized to the **White** point of view (UCI reports side-to-move).
- **Debounce**: Analysis/Learn hooks call `search` only after the position has been stable for 150 ms; any new position cancels the old search.
- **Capabilities probe**: after `uci`, read `option name UCI_Elo … min … max …` and `Skill Level` to build bots from the *real* range (prompt asks to verify the ~1320 floor).
- **Unit-testable without a browser**: the worker is behind a `WorkerLike` interface; tests inject a fake that replays UCI transcripts.

### 2.2 Bots (Phase 6)

Level config: `{ name, approxElo, skill?, uciElo?, movetimeMs, depth, multiPv, temperature, blunderRate, maxCpLoss }`.
- ≥ ~1400 levels: `UCI_LimitStrength` + `UCI_Elo` (clamped to the build's reported range).
- Below the floor (400, 600, 800, 1000, 1200): `Skill Level` 0–~8, small `movetime`/depth, **MultiPV 4–5**, then choose with a **softmax over centipawn loss** (temperature per level) plus a small level-dependent chance to take a "natural" mistake (a move within `maxCpLoss` of best, never a random hanging-queen blunder). Mistake chance rises in sharp positions and when the clock is low.
- Bots follow book for the first N plies (random choice weighted by explorer frequency) so openings are met realistically.
- `selectBotMove(candidates, level, rng)` is a pure function with a seeded RNG → deterministic tests (e.g. at level 400 the best move is chosen less often than at level 1500 over 2,000 seeded samples; it never picks a move losing more than `maxCpLoss`).
- **Honesty note**: labels are *approximate*. I can test that the ladder is monotonic (bot-vs-bot match results) but cannot calibrate to chess.com ratings; the UI will say "≈".

---

## 3. Data schemas

```ts
// src/data/types.ts  (shared by scripts/ and app)
type Side = 'white' | 'black';
type StyleTag = 'aggressive' | 'solid' | 'trappy' | 'positional';
type Difficulty = 1 | 2 | 3;

interface Arrow { from: string; to: string; color?: 'green'|'red'|'blue'|'yellow' }

interface TreeNode {
  san: string;            // move leading INTO this node ('' for root)
  fen: string;            // position AFTER the move (filled by build script; validated)
  comment: string;        // plain-language "why" (≤ ~200 chars, no unexplained jargon)
  plan: string;           // "what to do from here"
  arrows: Arrow[];
  frequency?: number;     // 0..1 share among siblings at the target rating band; absent if no explorer data
  frequencyGames?: number;// sample size, so tiny samples can be hidden
  isMainLine: boolean;
  trap?: string;          // trap id if a known trap can start here (Trap alert badge)
  children: TreeNode[];
}

interface Opening {
  id: string; name: string; eco: string; side: Side;
  category: 'e4-open'|'e4-vs-1e4'|'d4'|'flank'|'gambit'|'defense-vs-1e4'|'defense-vs-1d4'|'anti-threat'|'trap';
  difficulty: Difficulty; tags: StyleTag[];
  summary: string; keyIdeas: string[]; pawnStructureNote: string; commonMistakes: string[];
  traps: TrapRef[];       // ids into traps table
  videos: string[];       // always empty in curated source; resolved at build from gotham-videos + overrides
  tree: TreeNode;
}

interface Trap { id: string; name: string; side: Side /* who springs it */; moves: string /* SAN line */; explanation: string; fenStart: string }

// Catalog (Lichess dataset), produced by scripts/build-openings.ts
interface CatalogEntry { eco: string; name: string; pgn: string; epd: string; ply: number }

// Videos (YouTube API output, never hand-written)
interface GothamVideo { id: string; title: string; publishedAt: string; thumbnail: string }
// video-overrides.json: { pin: { [openingId]: string[] }, remove: { [openingId]: string[] } }
```

Curated content is authored in a compact text DSL (`src/data/repertoire/*.rep`, one file per family) such as:

```
@opening italian-game  white  eco:C50  diff:1  tags:solid,trappy
1. e4 e5            ! Take the center and open lines for the bishop and queen.
2. Nf3 Nc6          ? Their natural replies. [60%] [Nc6]
3. Bc4              ! Aims at f7, the weakest square near Black's king.
  3... Bc5 {main}   -> Giuoco Piano …
  3... Nf6          -> Two Knights …
```
The build script expands the DSL into `TreeNode`s, fills FENs, and **fails the build on any illegal or ambiguous move**. (Final syntax is nailed down in Phase 3 and documented in CLAUDE.md.) A JSON/TS authoring format is the fallback if the DSL proves awkward.

### IndexedDB (Dexie) tables
`settings` (singleton) · `srsCards` (`lineId`, `openingId`, `due`, `ease`, `interval`, `reps`, `streak`, `lapses`, `lastGrade`) · `drillSessions` · `games` (PGN, result, bot level, opening id, timestamps, optional review summary) · `reviews` (per-game move classifications, so review is cached) · `activity` (per-day counts for the streak) · `mistakeStats` (openingId + ply + count). Versioned schema with Dexie migrations from day one.

---

## 4. Opening data pipeline (`npm run build:data`)

1. `scripts/build-openings.ts` — download `a–e.tsv` → parse PGN with chess.js → `src/data/catalog.json` (+ an `epd → entry` index for Book detection and Explorer). Pinned to a commit SHA recorded in the output for reproducibility.
2. `scripts/build-repertoire.ts` — parse `.rep` files → validate every move with chess.js → emit `src/data/repertoire.json`. **Exits non-zero** on any illegal move, duplicate sibling, missing FEN transition, or unknown trap id. Also runs in `npm test`.
3. `scripts/fetch-frequencies.ts` — for each opponent-to-move node in the curated trees, query the Explorer (`/lichess`, `speeds=blitz,rapid,classical`, `ratings` per §6.3, `moves=8`), cache raw responses by `(fen, ratings)` in `scripts/cache/explorer.json`, honor 429 with a 60 s back-off, strictly 1 request at a time. Writes `src/data/frequencies.json`. Also reports **curated trees that omit a reply with > 10% share**, so I can add the missing branch.
4. `scripts/fetch-gotham-videos.ts` — YouTube Data API v3 exactly as specified (`channels.list forHandle=GothamChess` → uploads playlist → `playlistItems.list`; **no `search.list`**). Writes `src/data/gotham-videos.json`, then builds `video-matches.json` by fuzzy title matching against opening names and aliases; `video-overrides.json` is hand-editable and wins.
5. `scripts/sanity-engine-report.ts` (report-only, never fails) — runs the lite engine over main-line nodes and lists moves where the engine eval swings > 1.5 pawns, so I catch annotation claims that are tactically wrong. Gambits (Danish, Halloween, Jerome, Englund) are expected to show swings and are flagged "intentional".

**Content honesty**: lines are validated for *legality* by chess.js and checked for *soundness* by the engine report; the written explanations are my own, at a 500–1000 level. I'll mark anything I'm unsure of rather than assert it, and I'd suggest you spot-check a few openings you know well.

---

## 5. Game Review rules (one module: `src/lib/review/`)

- **Win probability** `winPct(cp) = 50 + 50 * (2 / (1 + exp(-0.00368208 * cp)) − 1)` (Lichess). Mate → 100/0.
- **Move accuracy** `103.1668 * exp(−0.04354 * (winBefore − winAfter)) − 3.1669` (+1 uncertainty bonus, clamped 0–100). **Game accuracy** = mean of the volatility-weighted mean and the harmonic mean over a sliding window, per Lichess. A code comment states chess.com's formula is proprietary.
- **Drop** = `winPct(best, mover POV) − winPct(played, mover POV)`.
- Grades in the order: **Book** (position's EPD is in the catalog, and we're still in the opening) → **Brilliant** → **Great** → **Best** (played = engine #1) → by drop: Excellent < 2, Good < 5, Inaccuracy 5–10, Mistake 10–20, Blunder > 20. **Miss** overrides Good/Inaccuracy/Mistake when the opponent's previous move was a Mistake/Blunder (drop ≥ 10) *and* the best reply would have recovered ≥ 10 points *and* the player didn't.
- **Great**: top move, and the 2nd-best MultiPV line is ≥ 15 win-prob points worse (an "only move"), or it is a tactic that turns a losing/equal position into a better one.
- **Brilliant**: best or within 2 points of best, a sound sacrifice (net material after the engine PV settles is ≥ 2 points lower than before, and the sacrificed piece isn't simply recaptured within the PV), the mover is not already winning (win% before < 85) and not still losing after.
- Needs MultiPV ≥ 2 at default depth 16 (configurable). Estimated cost on a laptop with lite-single: roughly 1–3 s per position → a 40-move game in 1–2 min with a progress bar and cancel. Results cached in `reviews`.
- All rules are table-driven and covered by tests with hand-built `(cp, multipv)` fixtures, including edge cases (mate scores, equal positions, forced single legal move).

## 6. Other logic

### 6.1 SRS (SM-2 style)
Card = one **leaf line from your side's perspective** (opening + path). Grade 0–5 derived from the run: perfect = 5, hints/one retry = 3–4, mistakes = 1–2, failed = 0. Standard SM-2: ease ≥ 1.3, intervals 1 → 6 → `interval × ease`, lapses reset reps. Pure function `schedule(card, grade, now)`; "Due today" queue = `due ≤ end of today` across openings.

### 6.2 Opening tree traversal
Helpers for: path breadcrumb, sibling options with frequency, weighted random reply (seeded RNG), enumerating leaf lines, finding a node by FEN/EPD (for transposition matches), and "left book" detection.

### 6.3 Rating-band mapping (documented in README and `scripts/config.ts`)
You said Lichess runs several hundred points above chess.com at this level. I'll use Explorer buckets **1000 and 1200** (Lichess 1000–1399) as the proxy for chess.com **~500–1000**, and make it a one-line config change (adding 1400 is an option). It's a judgment call and I'll state it as an assumption, not a measured conversion. Frequencies for a node with fewer than ~50 games are omitted instead of shown.

---

## 7. Routes and components

Routes (hash): `/play` `/learn` `/learn/:openingId` `/drill` `/openings` `/openings/:id` `/review` `/review/:gameId` `/analysis` `/progress` `/settings`.

```
App
└─ AppShell
   ├─ Sidebar (collapsible; nav items; due-today badge)
   ├─ <Outlet/> route pages
   │   └─ ThreeColumnLayout   (stacks below ~900px)
   │       ├─ BoardColumn
   │       │   ├─ PlayerCard (top)   avatar · name · rating · captured pieces · +material · Clock
   │       │   ├─ EvalBar + Board (Chessground wrapper, PromotionPicker, arrows, coords)
   │       │   └─ PlayerCard (bottom)
   │       └─ RightPanel (380–420px)
   │           ├─ Tabs (per feature)
   │           ├─ MoveList (numbered rows, current highlighted, click to jump)
   │           ├─ EngineLines (top 3, toggle)
   │           └─ ControlsBar (⏮ ◀ ▶ ⏭ · flip · settings)
   └─ ToastHost · Modal host · SkeletonLoaders
```
Feature folders: `features/play` (setup, game, result modal) · `features/learn` (TheirOptions, Breadcrumb, TrapAlert, SummaryCard) · `features/drill` (session, due queue, summary) · `features/review` (progress, EvalGraph, classification badges, key moments, Retry) · `features/analysis` · `features/openings` (library, detail, Explorer tab, tree view) · `features/progress` · `features/settings` · `features/videos` (VideoCard, embed, search fallback).

Keyboard: ←/→ step, ↑/↓ start/end, `F` flip, `Esc` close modal; every control has a focus ring and `aria-label`.

---

## 8. Visual design tokens (Tailwind `@theme`)

`--bg #312e2b` · `--panel #262421` · `--panel-2 #2b2926` · `--text #f5f5f4` · `--muted #a8a29e` · `--accent #81b64c` (primary green buttons) · board green `#ebecd0 / #739552`, plus brown, blue, gray themes · last-move `rgba(255,255,0,.4)` · check glow radial red · classification colors (Brilliant teal, Great blue, Best green, Excellent light green, Good muted green, Book brown, Inaccuracy yellow, Mistake orange, Miss pink-red, Blunder red). Contrast checked with a script in the polish phase. Own app name, own logo (simple SVG rook), own avatars (SVG/initials).

**Sounds**: I'll synthesize short move/capture/check/castle/promote/game-end sounds myself with a small WebAudio-offline render script (`scripts/make-sounds.ts` → WAV → committed in `public/sounds/`), so they are original and CC0, with no download or license risk. Played via WebAudio buffers (low latency).

**Pieces**: Lichess `cburnett` SVGs (GPLv2+), attribution in README and an in-app About/Credits section. Optionally one more openly licensed set (e.g. `chessnut`, Apache-2.0) so the "piece set picker" has a real choice; license re-confirmed before copying.

---

## 9. Quality plan

- **Vitest**: classifier, accuracy math, SRS, tree traversal, bot selection, engine UCI parser/queue (fake worker), data validation (all curated lines legal, FENs match, trap ids resolve, schema shape, no duplicate siblings).
- **Playwright**: one smoke spec per mode (Play, Learn, Drill, Review, Analysis, Openings, Progress, Settings) + screenshots at 1440×900 and 390×844 saved to `screenshots/phase-N/`; I view them to check the visual result. Real Stockfish runs in headless Chromium for engine tests.
- **Perf**: scrubbing moves debounces analysis and cancels stale searches (tested via fake-worker call logs and measured with a Playwright trace); no engine message handling on the main thread beyond parsing.
- **A11y**: keyboard-only pass, focus rings, `aria-label`s, and an automated contrast check of the token palette.
- Every phase ends with: `npm run lint`, `npm run typecheck`, `npm test`, dev server running, Playwright screenshots, a local git commit, and a short report.

---

## 10. Folder map

```
Chess Openings/
├─ PLAN.md  CLAUDE.md  README.md  LICENSE(GPL-3.0)  .env.example  .gitignore
├─ index.html  vite.config.ts  tsconfig*.json  eslint.config.js  .prettierrc  playwright.config.ts
├─ public/
│  ├─ engine/      stockfish-19-lite-single.{js,wasm}  Stockfish-Copying.txt
│  ├─ pieces/      cburnett/*.svg  + LICENSES
│  ├─ sounds/      *.wav (self-made)
│  └─ avatars/
├─ scripts/        build-openings.ts build-repertoire.ts fetch-frequencies.ts fetch-gotham-videos.ts
│                  sanity-engine-report.ts make-sounds.ts config.ts  cache/
├─ src/
│  ├─ app/         App.tsx routes.tsx providers
│  ├─ components/  board/ layout/ ui/ (Button, Modal, Toast, Skeleton, Tabs)
│  ├─ engine/      EngineService.ts uci.ts bots.ts useEngine.ts
│  ├─ features/    play learn drill review analysis openings progress settings videos
│  ├─ lib/         review/ srs/ tree/ chess/ (pure, tested)
│  ├─ data/        types.ts repertoire/*.rep catalog.json repertoire.json frequencies.json
│  │               gotham-videos.json video-overrides.json video-matches.json
│  ├─ db/          schema.ts (Dexie)  repositories
│  ├─ stores/      settingsStore gameStore ...
│  └─ styles/
├─ tests/          unit/ e2e/
└─ screenshots/    phase-1/ …
```
Path aliases: `@/*` → `src/*`, `@scripts/*` → `scripts/*`. `no-explicit-any` is an error in `src/lib`, `src/engine`, `src/data`.

---

## 11. Phase checklist

Each phase ends with lint ✅ typecheck ✅ tests ✅ dev server ✅ screenshots ✅ commit ✅ report.

- [x] **Phase 1 (done) — Scaffold, shell, board.** Toolchain (scratchpad Node), Vite/TS/Tailwind/ESLint/Prettier/Vitest/Playwright, `git init`. App shell + sidebar + theme tokens. `<Board>` with drag + click-to-move, dots/capture rings, last-move + check highlight, promotion picker, arrows/right-click, coords, flip, animation speed. Move list, controls bar, keyboard nav, captured pieces/material. Settings (board theme, piece set, sound, coords, eval-bar toggle, animation) persisted via Dexie. Self-made sounds. Skeletons, toasts, empty states.
  *Exit*: free play against yourself is smooth; settings persist across reload; mobile layout stacks.
- [x] **Phase 2 (done) — Engine + analysis board.** `EngineService`, UCI parser tests, worker wiring, eval bar (animated, `M3`), engine lines (MultiPV 3, toggle), debounced analysis, cancel stale, Analysis page with FEN/PGN import/export and position setup. Verify real option ranges (UCI_Elo floor).
  *Exit*: stepping through a PGN keeps 60 fps and shows correct evals; Playwright test sees a real `bestmove`.
- [x] **Phase 3 (done) — Data pipeline, repertoire, Library/Explorer.** Catalog build, `.rep` DSL + validator (fail on illegal moves), **35–45 openings** per the prompt's list incl. trap table, Library (search, filters, mini boards, mastery ring placeholders), Opening page, Explorer tab. Frequencies script written and run **if you've supplied `LICHESS_TOKEN`**; otherwise UI hides bars and the report says so.
  *Exit*: `npm run build:data` and the validation test pass; every listed opening/trap is present; engine sanity report reviewed.
- [x] **Phase 4 (done) — Learn.** Line stepper, arrows, "why"/plan, "Their options" with frequency bars, branch navigation, breadcrumb + go-back-to-branch, Trap alert + step-through, eval/top-line with hide toggle, summary card.
- [x] **Phase 5 (done) — Drill.** Weighted opponent replies, wrong-move handling (undo, red X, one-line reason, arrow, must replay), SM-2 scheduling in Dexie, Due-today queue, drill types (single, all-White, all-Black, random position, traps), session summary.
- [x] **Phase 6 (done) — Play vs Engine.** Setup screen, 9 bot levels, book-follow, clocks (10+0, 5+3, 3+2), premoves, hints, takebacks, eval toggle, resign/draw offer, leaving-book notice, result modal, history. Bot ladder test.
- [x] **Phase 7 (done) — Game Review.** Review engine pass with progress + cancel, classifier module + tests, accuracy, eval graph, counts, key moments, show-best, Retry.
- [x] **Phase 8 (done; needs YOUTUBE_API_KEY to fetch real videos) — Videos.** YouTube script (needs `YOUTUBE_API_KEY`), fuzzy matcher + overrides, VideoCard with click-to-load nocookie embed, search fallback links, Learn sidebar integration. With no key, UI ships in its "no match → search link" state.
- [x] **Phase 9 (done) — Progress, polish, deploy.** Dashboard (streak, due, mastery rings/heatmap, bot record, worst openings), responsive and a11y pass, contrast check, README (setup, scripts, data sources, licenses, Stockfish GPL note), GitHub Pages workflow (`base` from repo name; **not pushed** until you say so).

---

## 12. What I need from you

| When | What | If missing |
|---|---|---|
| **Now** | Approve this plan (or tell me what to change). | I stop here. |
| **Now / before running it yourself** | Install **Node 24 LTS** (nodejs.org). I don't need it to build, but you do for `npm run dev`. | I build with a throwaway Node; you can't run it yet. |
| **Phase 3** | A free **Lichess personal API token** (lichess.org → Preferences → API access tokens, no scopes) as `LICHESS_TOKEN` in `.env`. | Frequency bars are hidden, and drill/learn use authored order and uniform weights. Never invented. |
| **Phase 8** | A **YouTube Data API v3 key** as `YOUTUBE_API_KEY` in `.env`. | No videos are matched; every opening shows the search link. |
| **Phase 9** | A GitHub repo name and your OK before anything is pushed. | Deploy config is written but nothing is published. |

## 13. Risks

1. **Content volume** (35–45 openings × branching trees × annotations) is the largest single effort; Phase 3 will be big. The DSL plus validation keeps it correct, but the writing is mine and deserves your spot-check.
2. **Bot realism below ~1300** is heuristic. I'll tune and test for monotonic strength, not claim exact Elo.
3. **Brilliant/Great detection** is inherently approximate (chess.com's is proprietary). Rules above are documented and tested, but expect disagreements with chess.com on some moves.
4. **Toolchain churn**: Vite 8 / Tailwind 4 / TS 6 are new to me in practice. I'll read installed typings and docs at each step and record deviations here.
5. **Local-only Node** in my scratchpad can be cleared by a reboot; if so I re-download it. Nothing in the project depends on it.

## Follow-up: popular replies the trees did not cover
- The frequency fetch (1000–1200 rated) found 788 opponent replies played >10% of the time that the curated trees lacked.
- Added branch grafting (`src/data/repertoire/branches*.ts`, `scripts/gen-branches.ts`): each gap now has the reply plus Stockfish's best answer (depth 16) with a short templated explanation. The coverage check reports 0 missing. Hand-written entries can replace any of them.
- The generated explanations are descriptive (what the move does, how common it is, Stockfish's verdict), not full lessons; the main lines stay hand-written.

## Follow-up: chess.com-style feel (arrows, board, sounds, move guide)
- **Arrows**: Chessground's arrows are replaced by `ArrowLayer`, an SVG overlay: translucent shafts with a triangular head, knight moves drawn as an L, right-drag to draw, right-click a square to highlight it, Shift/Ctrl/Alt for red/blue/yellow, drawing the same arrow again removes it, and any left click clears them. Existing screens keep passing `DrawShape`s. E2E tests now look for `[data-mark=arrow]` instead of `.cg-shapes`.
- **Board look**: translucent yellow last-move/selected squares, small dark move dots and capture rings, red premoves, lowercase coordinates, borderless player bars, striped move list with figurine notation (`MoveText`; setting "Figurine notation").
- **Sounds**: re-synthesized as softer, rounder wooden thocks with a short room tail (`scripts/make-sounds.ts`), plus a game-start sound. They are original; chess.com's recordings are not used (project rule 5). They can only be checked numerically here, not by ear.
- **Move guide**: in Learn, every move from the current position (the book's moves and the other moves players choose) with its role (Recommended, Also good, Main reply, Trap, Mistake, Not in your book), its types (Develops, Castles, Capture, Check, Center pawn, …), how often it is played and a plain-language explanation. Hover previews the move on the board, filters narrow the list, and any move can be opened on the analysis board (`/analysis?fen=`).
- **Not done**: a chess.com-style piece set (their Neo pieces are proprietary; the four bundled free sets remain) and engine ratings for out-of-book moves (use "Analyze it").

## Follow-up: sounds measured against a real board, "why this move", chess.com-style polish
- **Sounds**: a real wooden-board recording was used only as a measuring stick (envelope and spectrum; nothing copied). My first synthesis rang about four times too long (-40 dB after ~200 ms against ~40 ms for the real thing). `scripts/make-sounds.ts` now models a dry tok: a short low thump near 85 Hz, tightly spaced 600–1100 Hz resonances that decay in ~10 ms, a tiny contact burst and a small room tail. Captures are brighter and mid-heavy like the real one. Result (move: -40 dB at ~55 ms, 53–63% of energy under 300 Hz; capture: 58% between 0.8–2 kHz) is close to the reference. Still not verified by ear.
- **Why this move**: wherever the app tells you the book move (Learn's recommended move, the Drill hint and wrong-move feedback, and the Play "you left the book" notice) it now says why the move is played (the author's comment) and what it accomplishes. The second part is computed from the position (`lib/chess/moveEffects.ts`: squares controlled, lines opened for your pieces, threats, defense, castling prospects), so it is always true of the move. UI: `components/board/WhyMove.tsx`.
- **Look**: wider sidebar with bigger bold labels and green icons, heavier primary buttons with a thicker "3D" edge, and a Play page with a board preview, player strips and a full-width Start button next to the options.

## Follow-up: teaching, not just showing (six steps)
1. **Practice this line** (Learn): an active quiz on the line you are viewing, using the Drill engine (checked moves, explained mistakes, spaced-repetition grading).
2. **Three-level hint**: piece, then square, then the whole move with its reason; levels 1-2 cost one grade, level 3 costs more.
3. **Weak spots**: lines ranked by failed runs, slips in review, ease and streak (`lib/drill/weak.ts`). Per-line counters (`attempts`, `failures`, `moves`, `firstTry`) live on the SRS card; older cards simply lack them.
4. **Per-line progress**: the Progress page lists every practiced line with status, first-try accuracy and runs (`lib/drill/lineStats.ts`). Stored in IndexedDB, so it survives reloads.
5. **Drill controls**: flip, take back (never forgives mistakes or hints), restart.
6. **Home screen**: "Start here" for newcomers (steps plus one button to the easiest White opening, a product choice, not a theory claim) and "Today" for returning users (continue, review due, weak spots). The move guide in Learn starts folded.
- Note: the 788 generated lines still carry templated explanations; they are descriptive, not expert commentary.
- Tests that assumed the opponent always plays the main reply (`1.e4 e5`) were made order-independent, because replies are now chosen by real frequency.

## Follow-up: Explore, an interactive analysis mode
Approved plan, built in six steps (each with tests):
1. **Explorer client**: Lichess opening explorer with the user's own token (Settings), cache, rate limit, statuses. CLAUDE.md rule 3 now allows exactly this runtime call.
2. **Explore page**: move both sides, "Practice my side" / "Explore both sides", opening-name card.
3. **Opponent replies**: percentages and game counts from the explorer at a chosen rating range (6 bands; default 1000-1399 to match the shipped data). Without a token the shipped data is used for book positions and labeled; otherwise a message. Practice mode plays replies by real frequency.
4. **Move check**: Stockfish (worker, capped) rates the move just played with the same thresholds as Game Review, with popularity and a generated explanation (what it aims to do, what it gives up).
5. **Best next move**: Stockfish's top choice next to the most popular move at the rating, what each does, what the popular move costs. Positions with too few games (<50) are marked "left known theory" and switch to engine-only (practice replies come from Stockfish).
6. **Learning links**: "Add to review" (Drill -> Saved positions, part of today's review), and popular replies that Stockfish calls mistakes are flagged with the punishing move, which can be saved too.
Limits worth knowing: Stockfish lite at depth <= 14 is a guide, not a verdict; explanations are templated from facts (not coach commentary); percentages need the user's own Lichess token; the bundled fallback covers only positions in the book at one rating range.

## Follow-up: three looks, light and dark (visual redesign)
- **Looks** (chosen in Settings → Appearance, each with Light / Dark / Device): *Midnight Green* (Inter, green accent, green board), *Paper & Wood* (Fraunces headings, forest green and brass on paper or walnut, maple and walnut board), *Clean Minimal* (Inter, indigo accent, blue-gray board). The board follows the look unless a fixed board color is chosen ("Match the look").
- **Tokens**: all colors, type, radius, shadow and annotation colors are CSS variables in `theme.css`; ~35 hard-coded colors in components were replaced. `themeContrast.test.ts` verifies 4.5:1 text contrast for 20 pairs in all six palettes.
- **Settings**: the preview board now sits to the right of the appearance controls (sticky), shows sample annotations, and is draggable.
- **Annotations**: your arrows are orange, your squares red; Shift, Ctrl/Cmd and Alt give green, blue and yellow; engine arrows are blue, hint arrows green. Long-press a square on a touch screen to highlight it (press again to remove, tap to clear).
- **Motion** (150-360 ms, off with reduced-motion): page fade-in, card pop-in, a quiet ring for a right move and a short shake for a wrong one in drills.
- **Layout**: phone top bar with sound and light/dark toggles, a five-item bottom bar plus "More", a thin horizontal eval bar above the board, and a lesson header that no longer truncates the title.
- **Fonts**: Inter, Fraunces and JetBrains Mono, SIL Open Font License 1.1, bundled through Fontsource (no requests to Google).


## Follow-up: three sections (Learn, Drill, Analyze)
- Sidebar reduced from ten items to three; Home became the top of Learn (start-here / continue / streak), Openings the "Browse all" tab, Play the "Play it out" tab and Progress a tab of Drill; Review, Analysis and Explore became the Games, Board and Position tabs of Analyze. Routes are unchanged except `/` (redirects to `/learn`). Settings is a menu in the sidebar footer (phone: last tab) with a link to the full page; the Explore panel's rating select moved into that menu.
- Shared analysis panel (`components/analysis`): eval bar, move quality, popular-reply percentages, recommended move. Mounted as an Analysis tab in lessons and drills (recommendation hidden on the learner's move) and in all three Analyze screens. Explore's cards and hooks moved there from `features/explore`.
- Analyze arrows (`analyzeArrows`, default off) replace the old best-move-arrow setting; hover and engine arrows follow it, user arrows do not.
- Piece sets: 15 (11 added from lila, free licenses only). Default look: Paper & Wood.
