/** The three looks of the site, each available in a light and a dark mode. Tokens live in styles/theme.css. */
export type LookId = 'midnight' | 'paper' | 'minimal';
export type ModePref = 'dark' | 'light' | 'system';
export type Mode = 'dark' | 'light';

export interface LookInfo {
  id: LookId;
  label: string;
  tagline: string;
  /** Typeface credits (all SIL Open Font License, bundled with the site). */
  fonts: string;
  /** Preview swatches per mode: page, card, accent, text. */
  swatch: Record<Mode, { bg: string; panel: string; accent: string; ink: string }>;
}

export const LOOKS: readonly LookInfo[] = [
  {
    id: 'midnight',
    label: 'Midnight Green',
    tagline: 'Sleek and focused, with a confident green.',
    fonts: 'Inter',
    swatch: {
      dark: { bg: '#1f1e1c', panel: '#2a2927', accent: '#7fb944', ink: '#f3f1ee' },
      light: { bg: '#f4f2ee', panel: '#ffffff', accent: '#3f7a15', ink: '#1f1d1a' },
    },
  },
  {
    id: 'paper',
    label: 'Paper & Wood',
    tagline: 'A warm study: paper, ink and walnut.',
    fonts: 'Fraunces (headings), Inter',
    swatch: {
      dark: { bg: '#221a14', panel: '#2d231b', accent: '#8fc06a', ink: '#f3e7d3' },
      light: { bg: '#f3ead9', panel: '#fbf6ea', accent: '#2f6b3a', ink: '#2b2118' },
    },
  },
  {
    id: 'minimal',
    label: 'Clean Minimal',
    tagline: 'Calm and airy, with a cool indigo accent.',
    fonts: 'Inter, JetBrains Mono',
    swatch: {
      dark: { bg: '#0f1115', panel: '#171a21', accent: '#9aa1ff', ink: '#eef0f3' },
      light: { bg: '#f6f7f9', panel: '#ffffff', accent: '#4f46e5', ink: '#111827' },
    },
  },
];

export const DEFAULT_LOOK: LookId = 'midnight';
export const DEFAULT_MODE: ModePref = 'dark';

export const isLook = (v: unknown): v is LookId => v === 'midnight' || v === 'paper' || v === 'minimal';
export const isModePref = (v: unknown): v is ModePref => v === 'dark' || v === 'light' || v === 'system';

export function resolveMode(pref: ModePref, systemPrefersDark: boolean): Mode {
  return pref === 'system' ? (systemPrefersDark ? 'dark' : 'light') : pref;
}

export function getLook(id: LookId): LookInfo {
  return LOOKS.find((l) => l.id === id) ?? LOOKS[0]!;
}
