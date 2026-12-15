Act as a senior full-stack engineer with strong product-design taste. Build me a complete, production-quality chess opening training web app inside this VS Code workspace. It will be my main chess practice tool, so it has to look polished and feel as smooth as chess.com, not like a demo.

Task:
- Build a browser-based chess opening trainer whose layout, interaction feel and feature set closely mirror chess.com: dark UI, board in the center with an eval bar, player cards above and below the board, a tabbed right-hand panel with the move list, and a left navigation sidebar.
- Center it on the openings most useful for a player rated 500–1000 Elo, and give each one a lesson, a drill, a play-against-the-engine mode and linked GothamChess YouTube videos.
- Work in phases (listed under Deliverable). Plan first, then build and verify one phase at a time. Don't try to generate the whole app in one pass.

Known details:
- I am the only user. I'll run it locally from VS Code and may later host it as a static site (e.g. GitHub Pages).
- Rating range to target: 500–1000 Elo.
- Required modes: (1) an opening sequence mode that teaches the main line, the likely opponent responses at each move, and what to do in each case; (2) a play mode where I choose a difficulty and play the opening against the engine.
- Required features: engine evaluation, best-move suggestions, a large opening database, a chess.com-like structure and layout, and links to GothamChess videos that explain each opening.
- Known-good building blocks: chess.js (rules), Stockfish.js by nmrugg (npm package `stockfish`, WASM, originally built for chess.com's in-browser engine), and the Lichess `chess-openings` dataset (github.com/lichess-org/chess-openings, CC0, about 3,500 named openings with ECO codes, in a.tsv–e.tsv).

Requirements:

Tech stack and architecture:
- Use Vite + React + TypeScript (strict mode), Tailwind CSS, Zustand for state, chess.js for legality and PGN/FEN, and react-chessboard (or Lichess's chessground if it gives a better chess.com feel; pick one and justify it in PLAN.md).
- Before writing integration code, check the current docs and installed versions of each library instead of relying on memory. APIs change between versions.
- Run Stockfish in a Web Worker behind a typed `EngineService` that queues commands, parses UCI `info`/`bestmove` output, supports MultiPV, can cancel a running search, and never blocks the UI thread.
- Use the single-threaded "lite" Stockfish WASM build by default, because GitHub Pages can't send the COOP/COEP headers that the multi-threaded build needs. If cross-origin isolation is available locally, make the stronger build an optional setting.
- Keep data local-first: save progress, drill schedules, settings and finished games in IndexedDB (Dexie or idb-keyval). No login or backend.
- Folder structure: `src/features/<mode>`, `src/components/board`, `src/engine`, `src/data`, `scripts/` (data pipelines), `public/` (engine files, sounds, piece sets).
- Use path aliases, ESLint + Prettier, and no `any` types in core logic.

Layout and visual design (chess.com-inspired, never copied):
- App shell: collapsible left sidebar with icon + label nav items (Play, Learn, Drill, Openings, Review, Analysis, Progress, Settings); board area in the center; right panel about 380–420px wide with tabs.
- Board column: vertical eval bar to the left of the board (white fills from the bottom, smooth animation, a number label, mate shown as "M3"); opponent card above the board and mine below, each showing an avatar, name, rating, captured pieces with material difference (+2) and a clock when timed.
- Right panel: move list in numbered two-column rows (1. e4 e5) with the current move highlighted and clickable to jump to any position, an engine-lines section (top 3 lines with evals, togglable), and a controls bar (⏮ ◀ ▶ ⏭, flip board, settings).
- Theme: dark charcoal background (~#312e2b) and panels (~#262421), green board by default (light ~#ebecd0, dark ~#739552), yellow highlight on the last move's from/to squares, red glow on a king in check, prominent green primary buttons, rounded cards, soft shadows, a clean sans-serif font.
- Board feel: drag-and-drop plus click-to-move, legal-move dots and capture rings, smooth piece animation (about 150–200ms), a promotion picker, coordinates on the board edge, right-click arrows and square highlights, arrow keys to step through moves, F to flip.
- Settings: board themes (green, brown, blue, gray), piece set picker, sound on/off, show eval bar, show coordinates, animation speed.
- Sounds: distinct move, capture, check, castle, promotion and game-end sounds from CC0 or self-made files.
- Piece sets: only openly licensed sets (e.g. Lichess's cburnett set; confirm the license and include attribution).
- Responsive: the board scales to the viewport, and below about 900px wide the panels stack under the board.
- Polish: skeleton loaders, empty states, toasts and subtle hover/focus states. It should feel finished.

Opening database:
- Write `scripts/build-openings.ts` to download and parse the Lichess `chess-openings` TSVs into a typed JSON catalog (ECO, name, PGN, final position). This powers search, the Explorer, and "Book move" detection in Game Review.
- On top of that, build a hand-curated core repertoire of 35–45 openings for 500–1000 players, stored as a move tree (not just a single line), covering at minimum:
  - As White: Italian Game (Giuoco Piano, plus the Two Knights and the Fried Liver Attack), Scotch Game, Vienna Game and Vienna Gambit, London System, Queen's Gambit, Ruy Lopez basics, Danish Gambit, Evans Gambit, Bishop's Opening, Ponziani, King's Gambit.
  - As Black against 1.e4: Caro-Kann, Scandinavian, French, Sicilian (one beginner-friendly line), Petrov, and meeting the Italian/Two Knights from Black's side.
  - As Black against 1.d4: Queen's Gambit Declined, Slav, King's Indian Defense, Englund Gambit.
  - Defending against common low-rated threats: early queen attacks / Scholar's Mate, Stafford Gambit, Fried Liver, Englund, Halloween Gambit, Jerome Gambit.
  - Traps worth knowing: Legal's Mate, Blackburne Shilling, Fishing Pole, Lasker Trap, Elephant Trap, Noah's Ark Trap, Englund Gambit trap.
- Opening schema: `id, name, eco, side ('white'|'black'), category, difficulty (1–3), style tags (aggressive, solid, trappy, positional), summary, keyIdeas[], pawnStructureNote, commonMistakes[], traps[], videos[], tree`.
- Tree node schema: `san, fen, comment` (plain-language "why"), `plan` ("what to do from here"), `arrows[], frequency` (how often players at this level choose it), `isMainLine, children[]`.
- At each opponent move, include the 2–4 most common replies at this rating band. Get frequencies from the Lichess Opening Explorer API in a build-time script, filtered to the rating buckets that best match chess.com 500–1000 (Lichess ratings run several hundred points higher; document the mapping you use). Check the API's current auth requirements and rate limits before using it, and cache the results to JSON so the app never calls it at runtime.
- At build time, run every move in every curated line through chess.js, and fail the build on any illegal or mistyped move. Don't hand-write a line without validating it.
- Write annotations at a 500–1000 level: concrete and short ("Bc4 aims at f7, the weakest square near Black's king"), no jargon without a one-line explanation.

GothamChess videos:
- Write `scripts/fetch-gotham-videos.ts`. It reads `YOUTUBE_API_KEY` from `.env`, resolves the channel with `channels.list` (forHandle=GothamChess), pulls the full upload list through the uploads playlist with `playlistItems.list`, and saves video id, title, publish date and thumbnail to `src/data/gotham-videos.json`. Don't use `search.list`; it has a small daily quota.
- Fuzzy-match video titles to opening names and aliases (e.g. "Caro-Kann", "Caro Kann", "Fried Liver") into a candidate map, and add `src/data/video-overrides.json` so I can pin or remove matches by hand.
- On each opening page and in the Learn sidebar, show matched videos as thumbnail cards with an embedded player (youtube-nocookie.com iframe) and an "Open on YouTube" link.
- Where no match exists, show a "Search GothamChess on YouTube" link built as `https://www.youtube.com/results?search_query=gothamchess+<opening name>`.
- Never invent or guess video IDs or URLs. Every embedded video must come from the API output or the overrides file.
- Keep `.env` out of git and ship a `.env.example`.

Mode 1 — Learn (opening sequence and responses):
- Pick an opening, then step through the main line move by move. Each move shows its arrows, a short "why" comment, and the plan from that position.
- At each opponent move, a "Their options" panel lists the common replies with frequency bars (e.g. "…d5 42%, …Nf6 31%, …Bc5 18%"). Clicking one moves into that branch and shows "what to do from here".
- Show a breadcrumb of the current path through the tree, and let me go back up to any branching point.
- Add a "Trap alert" badge on nodes where a known trap is possible, with a step-through of the trap.
- Show the engine eval bar and top line, with a toggle to hide them so I can test myself.
- End each line with a summary card: key ideas, typical middlegame plan, the most common mistake at this level, and the related videos.

Mode 2 — Drill (line trainer with spaced repetition):
- I play my side from memory and the app plays the opponent's replies, chosen at random and weighted by frequency, so I see different branches over time.
- On a wrong move: undo it, show a red X on the square, explain in one line why the book move is better, show the correct move as an arrow, and make me play it before moving on.
- Track each line's mastery with an SM-2-style spaced-repetition schedule (due dates, ease factor, streak). Add a "Due today" queue across all openings.
- Drill types: a single opening, my whole repertoire as White or as Black, "random position from my repertoire", and trap drills.
- Session summary: accuracy, lines mastered, lines to review, time spent.

Mode 3 — Play vs Engine:
- Setup screen: choose my color, an opening (forcing the opening's moves at the start, or starting from its end position), difficulty, and an optional time control (none, 10+0, 5+3, 3+2).
- Difficulty: named bot levels at roughly 400, 600, 800, 1000, 1200, 1500, 1800, 2200 and max. Stockfish's `UCI_Elo` has a floor (about 1320 in recent versions; verify against the installed build), so build sub-1300 bots from `Skill Level`, low depth or short movetime, and sampling from MultiPV candidates with a tuned chance of picking weaker moves. Bots should make human-like mistakes, not random blunders every move.
- In-game options: hints (show best move once), takebacks, the eval bar on or off (off by default in play), resign, offer draw, a "leaving book" notice when the game leaves my repertoire, and premoves when a clock is running.
- After the game: a result modal with "Review game", "Rematch" and "New game", and the game saved to history.

Mode 4 — Game Review (chess.com-style):
- Analyze every move at a configurable depth (default about 16) with a progress bar, then show:
  - an accuracy % for each side, using Lichess's open win-probability accuracy formula (chess.com's exact formula is proprietary; mention that in a code comment);
  - move classifications with distinct icons and colors: Brilliant, Great, Best, Excellent, Good, Book, Inaccuracy, Mistake, Miss, Blunder;
  - a clickable eval graph across the game;
  - a count of each classification per player;
  - key moments, a "Show best move" button, and "Retry" to replay any mistake from that position.
- Classification rules (put them in one well-tested module):
  - Convert centipawns to win probability.
  - Grade each move by the win-probability drop against the engine's best move: Best if it is the engine's top move, Excellent under 2%, Good under 5%, Inaccuracy 5–10%, Mistake 10–20%, Blunder over 20%.
  - Book: the position is in the opening catalog.
  - Miss: the player failed to punish the opponent's previous mistake.
  - Great: the only move that holds, where the second-best move is much worse.
  - Brilliant: a sound piece sacrifice that is best or near-best and not in an already-winning position.
- Analysis board: free play, FEN/PGN import and export, set up a position, and full engine lines.

Mode 5 — Openings Explorer and Library:
- Searchable library with filters (side, first move, style, difficulty, has video, mastery status) and cards showing a mini board, name, ECO and mastery ring.
- Each opening page shows the board, main line, summary, key ideas, traps, a tree view, videos, and buttons for "Learn", "Drill" and "Play this opening".
- Explorer tab: from any position, list the catalog continuations and named openings that start from there.

Progress dashboard:
- Show a daily streak, drills due, mastery per opening (heatmap or rings), win/loss record against each bot level, and the openings where I make the most mistakes.

Quality:
- Unit tests (Vitest) for the move classifier, accuracy math, SRS scheduler, opening-tree traversal, bot move selection and data validation.
- Playwright smoke tests for each mode, plus screenshots of the main screens at desktop and mobile widths so you can check the visual result yourself.
- Engine work must keep the UI at 60fps: debounce analysis while I scrub through moves, and cancel stale searches.
- Accessibility: keyboard navigation, focus rings, aria labels on board controls, enough color contrast.

Guardrails:
- Don't use chess.com's name, logo, trademarks, proprietary piece sets, sounds or other assets. Copy the layout and interaction style only, and give the app its own original name.
- Don't fabricate chess content. Validate every opening line with chess.js, and keep frequencies and video links tied to real data from the scripts.
- Stockfish is GPLv3. Keep its license file and attribution, and note in the README that distributing the app requires its source to be available.
- Never commit API keys. Calls to external APIs (Lichess, YouTube) happen only in build scripts, never at runtime.
- Ask me before adding paid services, backends or major dependencies beyond this stack. Otherwise make sensible engineering decisions yourself and record them in PLAN.md.
- If a library's behavior differs from what this prompt assumes, follow the real behavior, adapt, and note it in PLAN.md rather than forcing it.

Deliverable:
- Start in plan mode: write `PLAN.md` (architecture, data schemas, component tree, phase checklist) and a project `CLAUDE.md` (conventions, commands, folder map). Wait for my go-ahead before writing code.
- Then build in these phases. After each one, run the dev server, lint, typecheck and tests, take Playwright screenshots, make a git commit, and give me a short report on what works, what's next and anything I need to do (like adding the YouTube API key):
  1. Scaffold, app shell, theme, and a fully interactive board with move list, sounds and settings.
  2. EngineService, eval bar, engine lines and the analysis board.
  3. Opening data pipeline, curated repertoire with validation, and the Library/Explorer.
  4. Learn mode.
  5. Drill mode with spaced repetition.
  6. Play vs Engine with bot levels.
  7. Game Review.
  8. GothamChess video pipeline and embeds.
  9. Progress dashboard, responsive and accessibility pass, final polish, README, and a GitHub Pages deploy config.
- End state: `npm run dev` runs the full app; `npm run build:data` rebuilds the openings, frequencies and videos; `npm test` passes; and the README explains setup, scripts, data sources and licenses.
