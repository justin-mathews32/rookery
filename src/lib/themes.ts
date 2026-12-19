import type { LookId } from './look';

/** 'auto' follows the look; the others are fixed colors. */
export type BoardThemeId = 'auto' | 'green' | 'brown' | 'blue' | 'gray';
export type PieceSetId =
  | 'cburnett'
  | 'merida'
  | 'chessnut'
  | 'rhosgfx'
  | 'letter'
  | 'pirouetti'
  | 'pixel'
  | 'shapes'
  | 'fantasy'
  | 'spatial'
  | 'celtic'
  | 'kiwen-suwi'
  | 'mpchess'
  | 'firi';

export interface BoardTheme {
  id: Exclude<BoardThemeId, 'auto'>;
  label: string;
  light: string;
  dark: string;
  /** Coordinate letters and numbers: on a light square, and on a dark square. */
  coordOnLight: string;
  coordOnDark: string;
}

export const BOARD_THEMES: readonly BoardTheme[] = [
  {
    id: 'green',
    label: 'Green',
    light: '#eeeed2',
    dark: '#769656',
    coordOnLight: '#4f6b36',
    coordOnDark: '#f4f4dc',
  },
  {
    id: 'brown',
    label: 'Brown',
    light: '#f0d9b5',
    dark: '#b58863',
    coordOnLight: '#7a5233',
    coordOnDark: '#fbeed6',
  },
  {
    id: 'blue',
    label: 'Blue',
    light: '#e4e9ec',
    dark: '#8ca2ad',
    coordOnLight: '#53707f',
    coordOnDark: '#f3f6f8',
  },
  {
    id: 'gray',
    label: 'Gray',
    light: '#e2e2e2',
    dark: '#8a8a8a',
    coordOnLight: '#5e5e5e',
    coordOnDark: '#f5f5f5',
  },
];

/** The board each look suggests when the board theme is "Match the look". */
export const LOOK_BOARD: Record<LookId, Exclude<BoardThemeId, 'auto'>> = {
  midnight: 'green',
  paper: 'brown',
  minimal: 'blue',
};

export function resolveBoardTheme(id: BoardThemeId, look: LookId): BoardTheme {
  return getBoardTheme(id === 'auto' ? LOOK_BOARD[look] : id);
}

export const PIECE_SETS: readonly { id: PieceSetId; label: string; credit: string }[] = [
  { id: 'cburnett', label: 'Classic', credit: 'Colin M.L. Burnett, GPLv2+' },
  { id: 'merida', label: 'Merida', credit: 'Armando Hernandez Marroquin, GPLv2+' },
  { id: 'chessnut', label: 'Chessnut', credit: 'Alexis Luengas, Apache 2.0' },
  { id: 'rhosgfx', label: 'Flat', credit: 'RhosGFX, CC0' },
  { id: 'mpchess', label: 'MP Chess', credit: 'Maxime Chupin, GPLv3+' },
  { id: 'firi', label: 'Firi', credit: 'James Faure, CC BY 4.0' },
  { id: 'kiwen-suwi', label: 'Kiwen Suwi', credit: 'neverRare, CC BY 4.0' },
  { id: 'pirouetti', label: 'Pirouetti', credit: 'pirouetti, AGPLv3+' },
  { id: 'letter', label: 'Letters', credit: 'usolando, AGPLv3+' },
  { id: 'shapes', label: 'Shapes', credit: 'flugsio, CC BY-SA 4.0' },
  { id: 'fantasy', label: 'Fantasy', credit: 'Maurizio Monge, MIT' },
  { id: 'spatial', label: 'Spatial', credit: 'Maurizio Monge, MIT' },
  { id: 'celtic', label: 'Celtic', credit: 'Maurizio Monge, MIT' },
  { id: 'pixel', label: 'Pixel', credit: 'therealqtpi, AGPLv3+' },
];

export function getBoardTheme(id: string): BoardTheme {
  return BOARD_THEMES.find((t) => t.id === id) ?? BOARD_THEMES[0]!;
}

/** A 2x2 tile of board squares as an SVG data URI; the board repeats it at 25% size. */
export function boardBackground(theme: BoardTheme): string {
  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 2 2" shape-rendering="crispEdges">` +
    `<rect width="2" height="2" fill="${theme.dark}"/>` +
    `<rect width="1" height="1" fill="${theme.light}"/><rect x="1" y="1" width="1" height="1" fill="${theme.light}"/>` +
    `</svg>`;
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
}

export const PIECE_CODES = ['wK', 'wQ', 'wR', 'wB', 'wN', 'wP', 'bK', 'bQ', 'bR', 'bB', 'bN', 'bP'] as const;
export type PieceCode = (typeof PIECE_CODES)[number];

/**
 * Absolute URL of a piece image. It must be absolute: the URL is stored in a CSS variable, and the
 * browser resolves relative URLs in CSS against the *stylesheet's* folder (dist/assets/), not the
 * page, which would 404 in the production build.
 */
export function pieceUrl(set: PieceSetId, code: string): string {
  const path = `${import.meta.env.BASE_URL}pieces/${set}/${code}.svg`;
  const base = typeof document !== 'undefined' ? document.baseURI : 'http://localhost/';
  return new URL(path, base).href;
}
