import type { BranchSource } from '../types';
import { AUTO_BRANCHES } from './branches.auto';

// Extra lines grafted onto the opening trees: the opponent replies that real 1000–1200 players choose
// but the main lines do not cover. Each entry names an opening, the position it attaches to (`at`,
// SAN from the start) and the new moves (`add`, same annotation syntax as the main lines).
//
// HAND_BRANCHES are written by hand and win over the generated ones. AUTO_BRANCHES come from
// `npm run build:data -- --only=branches` (scripts/gen-branches.ts): the opponent reply plus
// Stockfish's best answer with a short explanation. Replace any of them with a hand-written entry.

export const HAND_BRANCHES: BranchSource[] = [];

export const BRANCHES: BranchSource[] = [...HAND_BRANCHES, ...AUTO_BRANCHES];
