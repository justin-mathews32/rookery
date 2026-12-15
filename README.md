# Rookery — chess opening trainer

A local-first opening trainer for 500–1000 rated players. See `PLAN.md` for the architecture and phase checklist. (Full README arrives in phase 9.)

## Quick start

1. Install Node 22.12+ (24 LTS recommended) from https://nodejs.org
2. `npm install`
3. `npm run dev` and open the printed URL.

Other commands: `npm test`, `npm run lint`, `npm run typecheck`, `npm run build`, `npm run test:e2e` (first run: `npx playwright install chromium`).

## Licenses

The app is GPL-3.0-or-later (see `LICENSE`). Third-party pieces: Stockfish.js (GPLv3, `public/engine`), Chessground (GPL-3.0+), piece sets in `public/pieces` (see `public/pieces/LICENSES.md`), Lichess opening data (CC0). Sounds are synthesized by `scripts/make-sounds.ts` and are original.
