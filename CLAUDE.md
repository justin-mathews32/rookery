# CLAUDE.md — Rookery (chess opening trainer)

Read `PLAN.md` first; it is the source of truth for architecture, schemas and phases. This file holds conventions and commands. Update both if reality diverges from them.

## Project state
All nine phases of `PLAN.md` are built. Per-phase notes and deviations are in `PLAN.md` §0. The app is on GitHub (public) and deployed to GitHub Pages from `main`. `LICHESS_TOKEN` is set locally (frequencies are generated); the only missing key is `YOUTUBE_API_KEY` (videos fall back to search links).

## Environment gotchas
- This Mac had **no Node/npm/brew** when planned. Build and test with a throwaway Node (≥ 22.12, 24 LTS preferred) kept in the session scratchpad; never install system-wide without asking. The user needs Node 24 LTS to run it themselves.
- Git identity is configured. Commit locally per phase on `main`; **never push** or create a remote without explicit approval.
- Commit trailer: `Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>`.
- The project root is `Chess Openings/` (note the space; quote paths).

## Commands (once scaffolded)
| Command | What |
|---|---|
| `npm run dev` | Vite dev server |
| `npm run build` | Typecheck + production build (`dist/`) |
| `npm run lint` / `npm run format` | ESLint / Prettier |
| `npm run typecheck` | `tsc -b --noEmit` |
| `npm test` | Vitest (includes repertoire validation) |
| `npm run test:e2e` | Playwright smoke tests + screenshots to `screenshots/` |
| `npm run build:data` | Catalog → repertoire validation → frequencies → videos |
| `npm run build:data -- --only=openings` | One pipeline step |

## Conventions
- TypeScript **strict**; `no-explicit-any` is an error in `src/lib`, `src/engine`, `src/data`. Prefer `unknown` + type guards.
- Aliases: `@/` → `src/`, `@scripts/` → `scripts/`.
- **Pure logic in `src/lib/`** (no React/DOM imports): review classifier, accuracy, SRS, tree traversal, chess helpers. Everything there has unit tests.
- Engine: all Stockfish access goes through `EngineService`. Never `postMessage` to the worker from components. Scores are stored from **White's point of view**.
- Board: all board UI goes through `components/board/Board.tsx` (Chessground wrapper). Chessground is imperative; sync it from props, don't re-create it. Arrows and square highlights are **not** drawn by Chessground: `ArrowLayer` (SVG overlay, geometry in `lib/board/arrowGeometry.ts`) draws app arrows (from the `shapes` prop) and the user's right-drag arrows; Chessground only draws `customSvg` badges. Callers still pass Chessground `DrawShape`s (`brush`: green/red/blue/yellow).
- Move notation in UI goes through `MoveText` (figurine pictures with the letter kept as transparent text, so name/text queries still see `Nf3`).
- State: Zustand stores in `src/stores`; persisted data goes through `src/db` (Dexie) repositories only.
- Styling: Tailwind utilities + design tokens in `src/styles/theme.css`: color (`--color-*`, per look and mode), type (`--font-*`, `--text-*`), spacing (Tailwind's 4px step), radius (`rounded-card/control/chip`), shadow (`shadow-card/raised/board/btn`), annotations (`--ann-*`). **No hard-coded colors in components**; use utilities like `bg-panel`, `text-muted`, `bg-ink/10`, `border-line`. There are three looks (midnight, paper, minimal) x light/dark, applied as `<html data-look data-mode>` (early script in `index.html`, `useApplyTheme`); `themeContrast.test.ts` checks WCAG AA for every pair in every palette, so add new tokens there. Fonts (Inter, Fraunces, JetBrains Mono, all OFL) come from `@fontsource-variable/*`.
- Annotations are written for a 500–1000 player: short, concrete, any jargon explained in one line.
- Components: function components, named exports, one component per file, feature code stays inside `src/features/<mode>`.
- Prettier is the formatter; don't hand-format.

## Hard rules (from the brief)
1. **Never fabricate chess content.** Every curated move is validated by chess.js at build time; build fails on illegal moves. Frequencies and videos come only from script output.
2. **Never invent video IDs or URLs.** Embeds use IDs from `gotham-videos.json` or `video-overrides.json` only.
3. **No runtime calls to YouTube APIs, and no runtime calls to Lichess except the opening explorer with the user's own token** (Settings; stored only in that browser's localStorage, never in the repo or in saved settings; `lib/explorer`, cached and rate-limited). Never ship a token in the bundle. YouTube embeds load on click via `youtube-nocookie.com`; the video list comes from script output.
4. **Never commit secrets.** `.env` is git-ignored; keep `.env.example` current (`LICHESS_TOKEN`, `YOUTUBE_API_KEY`).
5. **Don't use chess.com's name, logo, sounds, pieces or other assets.** Layout/interaction style only.
6. Stockfish is GPL-3.0: keep `public/engine/Stockfish-Copying.txt`; the README must note the source-availability obligation. The app is GPL-3.0-or-later.
7. Ask before adding paid services, backends or large dependencies beyond the PLAN's stack.
8. If a library behaves differently from the plan, follow the real behavior and note it in `PLAN.md` §0.

## Testing gotchas
- **Never edit files while Playwright runs**: Vite hot-reloads the page mid-test and causes confusing failures. Long drill/play tests use `test.slow()`.
- Run long commands in the background and wait for completion; one command should not exceed ~2 minutes in the foreground.
- Scripts run by `tsx` must import runtime code with **relative paths** (the `@/` alias only works under Vite/Vitest/tsc).
- Chessground ignores later changes to a `Map` passed to `set()` (custom square highlights); `Board` keeps one stable Map and calls `redrawAll()`.
- **Test the production build, not only dev**: `npm run build && PW_PREVIEW=1 npx playwright test <spec>`. Dev hides bugs such as relative URLs inside CSS variables (they resolve against the stylesheet's folder `dist/assets/`, so piece images 404). Use absolute URLs (`pieceUrl()` does) and keep the "no request fails" check in `phase9.spec.ts` passing in both modes.
- Bot strength can only be verified empirically: `npx tsx scripts/bot-ladder.ts --games=10`.

## Layout: three sections
- The sidebar has three items (`lib/sections.ts`): **Learn** (lessons, Browse all), **Drill** (Practice, Play it out, Progress), **Analyze** (Games, Board, Position). Each older screen keeps its URL and shows as a tab (`SectionTabs`); `/` redirects to `/learn`. Phones get a bottom tab bar (three sections + Settings); between 900 and 1200 px the sidebar is always the icon rail. `Workspace` and `BoardColumn` subtract the tab strip with `--strip-h`.
- Secondary options (look, mode, board colors, piece set, sound, rating range) are in `SettingsMenu` (the Settings item); the full page is one link away.
- **One analysis panel** (`components/analysis/`): `useAnalysisData` (engine evaluation, move check, popular replies, recommendation) feeds `AnalysisPanel`; `AnalysisTab`/`PanelTabs` mount it as an "Analysis" tab in lessons and drills, and Analyze screens show it directly or as a tab. Add new analysis to the hook/panel, not to a page. `onPlay` is optional (lessons and drills do not let the panel move pieces). In Drill the recommendation is hidden while it is the learner's move.
- Engine and hint arrows are **off by default in Analyze** (`analyzeArrows`, `ArrowsToggle`); the user's own arrows and red squares always work.

## Explore (interactive analysis)
- `lib/explorer/` is the only code that talks to Lichess: `ExplorerClient` (one request at a time, ≥1.1 s apart, 429 back-off, answers cached in memory and IndexedDB `explorerCache` for a week, cancelable). It needs the user's own token (Settings → localStorage `rookery.lichessToken`, never in the repo, bundle or saved settings). Results are either the API's numbers or a status (`no-token`, `unauthorized`, `rate-limited`, `offline`, `error`); **the UI must show a message for those and never a made-up number**. Move lists from the API are filtered to legal moves.
- `engine/exploreEngine.ts` is a dedicated Stockfish worker for Explore with caps (`EXPLORE_LIMIT` depth 14 / 1.5 s, `QUICK_LIMIT` depth 12 / 0.7 s), one search at a time, cached. Engine start failures surface as errors (`EngineService.init` rejects).
- Pure logic lives in `lib/explore/` (`replies`, `explain`, `recommend`, `status`, `mistakes`, `saved`) with unit tests; wording is generated from facts and labeled as generated in the UI.
- Saved positions (Dexie v7 `savedPositions`) are practiced in Drill as `kind: 'saved'` items and scheduled with the same SRS (`pos:<epd>` cards).

## Phase protocol
At the end of every phase: `npm run lint && npm run typecheck && npm test`, start the dev server, run Playwright and **look at the screenshots**, commit, then report (works / next / what the user must do). Don't start the next phase until the report is given.

## Folder map
```
public/    engine/ pieces/ sounds/ avatars/
scripts/   data pipelines (build-openings, build-repertoire, fetch-frequencies, fetch-gotham-videos, sanity-engine-report, make-sounds)
src/app/        app root, routes
src/components/ board/ layout/ ui/
src/engine/     EngineService, UCI parser, bots
src/features/   home play learn drill review explore analysis openings progress settings videos
src/lib/        pure logic: review/ srs/ tree/ chess/
src/data/       types, repertoire/*.rep, generated JSON
src/db/         Dexie schema + repositories
src/stores/     Zustand stores
tests/          unit/ e2e/
screenshots/    per-phase Playwright output
```

## Repertoire authoring
Source of truth: `src/data/repertoire/*.ts` (`white-e4`, `white-d4`, `black-e4`, `black-d4`, `anti-threat`, `traps`), registered in `index.ts`. `src/data/repertoire.json` is generated and committed.

Each opening has a `line` template string of PGN-style movetext:
```
1. e4 {Why this move. | plan: What to do next | arrow: c4f7 red | trap: legal-mate | avoid}
1... e5 {Reply.}
(1... c5 {Alternative reply.} 2. Nf3 {…})      <- variation goes IMMEDIATELY after the move it replaces
```
- First child at each level is the main line. Write SAN exactly as chess.js normalizes it (`Ne7` not `Nge7` if only one knight can go there); the build fails otherwise.
- A comment (≥10 chars, ≤280) is required on every move. A `plan:` is required wherever it is the learner's move next. `trap:` ids must exist in `traps.ts`; every trap's `openingId` must list it in `traps`.
- `avoid` marks a move the learner could play but should not (shown in Learn, rejected in Drill).
- Move guide (Learn): `lib/repertoire/guide.ts` builds every move from a position (book moves + popular moves from `frequencies.json`, loaded lazily) with its type (`lib/chess/describeMove.ts`) and an explanation; UI in `features/learn/MoveGuide.tsx`.
- Check chess content with the engine before and after writing: `npx tsx scripts/lab.ts "e4 e5 Nf3" 14` (eval after each move) and `npx tsx scripts/sanity-engine-report.ts [--only=id]`.
- Extra branches (opponent replies the main lines skip) live in `branches.ts` (`HAND_BRANCHES`, hand-written, win) and `branches.auto.ts` (generated by `npm run build:data -- --only=branches`: the reply plus Stockfish's best answer, with templated explanations). Each entry is `{ id, at: 'SAN path', add: 'moves with {annotations}' }` and is grafted onto the tree at compile time (`graft` in `compile.ts`). Write a hand entry to replace a generated one: the generator skips anything already covered.
- After editing: `npm run build:data -- --only=repertoire`, then `npm test`.
