// Shared by the app and by the scripts/ pipelines. Keep this file free of runtime imports.

export type Side = 'white' | 'black';
export type StyleTag = 'aggressive' | 'solid' | 'trappy' | 'positional';
export type Difficulty = 1 | 2 | 3;
export type ArrowColor = 'green' | 'red' | 'blue' | 'yellow';

export type OpeningCategory =
  | 'e4-open' // 1.e4 e5 systems for White
  | 'd4' // 1.d4 systems for White
  | 'flank' // 1.c4, 1.Nf3 ...
  | 'gambit' // gambits you play
  | 'vs-e4' // Black repertoire against 1.e4
  | 'vs-d4' // Black repertoire against 1.d4
  | 'anti-threat'; // meeting common low-rated traps and tricks

export interface Arrow {
  from: string;
  to: string;
  color: ArrowColor;
}

export interface TreeNode {
  /** Move that leads INTO this node ('' for the root). Normalised SAN. */
  san: string;
  /** Position after the move (full FEN). */
  fen: string;
  /** Number of half-moves played from the opening's start position (root = 0). */
  ply: number;
  /** Plain-language "why". */
  comment: string;
  /** "What to do from here". Required wherever it is the learner's turn to move. */
  plan?: string;
  arrows: Arrow[];
  /** Share (0..1) of games at the target rating band, among the moves played from the parent position. */
  frequency?: number;
  /** Number of games behind `frequency`. */
  frequencyGames?: number;
  isMainLine: boolean;
  /** Id of a trap that can be sprung from this node. */
  trap?: string;
  /** A move the learner could play but should not (a known mistake). Shown in Learn, never accepted in Drill. */
  avoid?: boolean;
  children: TreeNode[];
}

export interface Opening {
  id: string;
  name: string;
  eco: string;
  /** The side the learner plays. */
  side: Side;
  category: OpeningCategory;
  difficulty: Difficulty;
  tags: StyleTag[];
  summary: string;
  keyIdeas: string[];
  pawnStructureNote: string;
  commonMistakes: string[];
  /** What to do once the opening is over (shown in the Learn summary). */
  middlegamePlan: string;
  /** Trap ids referenced by this opening. */
  traps: string[];
  /** Names used when matching videos (e.g. "Caro-Kann", "Caro Kann"). */
  aliases: string[];
  /** Unused placeholder: videos are resolved at runtime from video-matches.json + video-overrides.json (never hand-written ids). */
  videos: string[];
  tree: TreeNode;
}

export interface Trap {
  id: string;
  name: string;
  /** Who springs the trap (and benefits). */
  springer: Side;
  /** The side a learner would play to use it (equals springer) — kept for filtering. */
  openingId: string;
  /** SAN line from the start position, ending when the trap has paid off. */
  moves: string;
  /** Plain-language explanation: what the bait is, why it works, how to avoid falling for it. */
  explanation: string;
  /** How many half-moves in the line are "the setup"; the bait is the move after that (for step-through). */
  baitPly: number;
}

/** Source form: what is hand-written in src/data/repertoire/*.ts */
export interface OpeningSource {
  id: string;
  name: string;
  eco: string;
  side: Side;
  category: OpeningCategory;
  difficulty: Difficulty;
  tags: StyleTag[];
  summary: string;
  keyIdeas: string[];
  pawnStructureNote: string;
  commonMistakes: string[];
  traps?: string[];
  aliases?: string[];
  /**
   * PGN-style movetext with variations in parentheses. Each move may be followed by one `{...}`
   * annotation: `{ why text | plan: what to do | arrow: c4f7 green | trap: legal-mate }`.
   */
  line: string;
}

/** A line grafted onto an opening's tree: `at` is the SAN path to the attachment point, `add` the new moves. */
export interface BranchSource {
  id: string;
  at: string;
  add: string;
}

export interface TrapSource {
  id: string;
  name: string;
  springer: Side;
  openingId: string;
  moves: string;
  explanation: string;
  /** Number of half-moves before the "bait" move. */
  baitPly: number;
}

export interface CatalogEntry {
  eco: string;
  name: string;
  /** Original PGN from the Lichess dataset. */
  pgn: string;
  /** Space-separated UCI moves. */
  uci: string;
  /** First four FEN fields of the final position. */
  epd: string;
  ply: number;
}

export interface FrequencyMove {
  san: string;
  games: number;
  /** Share of all games from this position (0..1). */
  share: number;
}

export interface FrequencyData {
  generatedAt: string;
  source: string;
  ratings: number[];
  speeds: string[];
  /** Keyed by EPD of the position BEFORE the move. */
  positions: Record<string, { total: number; moves: FrequencyMove[] }>;
}

/** One upload from the GothamChess channel, exactly as returned by the YouTube Data API. */
export interface GothamVideo {
  id: string;
  title: string;
  publishedAt: string;
  thumbnail: string;
}

export interface GothamVideoFile {
  /** null until scripts/fetch-gotham-videos.ts has run with a YOUTUBE_API_KEY. */
  generatedAt: string | null;
  channel: { id: string; title: string; uploadsPlaylist: string } | null;
  videos: GothamVideo[];
}

/** Hand-edited: pin a video to an opening, or remove a wrong automatic match. Ids must exist in gotham-videos.json. */
export interface VideoOverrides {
  pin: Record<string, string[]>;
  remove: Record<string, string[]>;
}
