import { create } from 'zustand';
import { db } from '@/db/db';
import { DEFAULT_LOOK, DEFAULT_MODE, type LookId, type ModePref } from '@/lib/look';
import type { BoardThemeId, PieceSetId } from '@/lib/themes';

export interface Settings {
  /** The overall look of the site and its light/dark mode. */
  look: LookId;
  mode: ModePref;
  boardTheme: BoardThemeId;
  pieceSet: PieceSetId;
  sound: boolean;
  volume: number;
  showEvalBar: boolean;
  showCoordinates: boolean;
  /** Show piece pictures instead of letters in move lists (figurine notation). */
  figurine: boolean;
  /** Piece animation duration in ms; 0 turns animation off. */
  animationMs: number;
  sidebarCollapsed: boolean;
  showEngineLines: boolean;
  engineEnabled: boolean;
  /** Number of engine lines (MultiPV) in the analysis panel. */
  multiPv: number;
  analysisDepth: number;
  /** In Analyze: draw the engine's best move and hint arrows (off by default; your own arrows always work). */
  analyzeArrows: boolean;
  /** Show the engine evaluation and top line in Learn (turn off to test yourself). */
  learnEngine: boolean;
  /** Rating range for Lichess explorer percentages (a band id from lib/explorer/bands). */
  explorerBand: string;
}

export const DEFAULT_SETTINGS: Settings = {
  look: DEFAULT_LOOK,
  mode: DEFAULT_MODE,
  boardTheme: 'auto',
  pieceSet: 'cburnett',
  sound: true,
  volume: 0.7,
  showEvalBar: true,
  showCoordinates: true,
  figurine: true,
  animationMs: 180,
  sidebarCollapsed: false,
  showEngineLines: true,
  engineEnabled: true,
  multiPv: 3,
  analysisDepth: 18,
  analyzeArrows: false,
  learnEngine: true,
  explorerBand: 'club',
};

const LS_KEY = 'rookery.settings.v1';

function readLocal(): Settings {
  try {
    const raw = localStorage.getItem(LS_KEY);
    if (raw) return { ...DEFAULT_SETTINGS, ...(JSON.parse(raw) as Partial<Settings>) };
  } catch {
    /* storage unavailable */
  }
  return DEFAULT_SETTINGS;
}

interface SettingsState extends Settings {
  set: <K extends keyof Settings>(key: K, value: Settings[K]) => void;
  reset: () => void;
}

function pick(s: SettingsState): Settings {
  return {
    look: s.look,
    mode: s.mode,
    boardTheme: s.boardTheme,
    pieceSet: s.pieceSet,
    sound: s.sound,
    volume: s.volume,
    showEvalBar: s.showEvalBar,
    showCoordinates: s.showCoordinates,
    figurine: s.figurine,
    animationMs: s.animationMs,
    sidebarCollapsed: s.sidebarCollapsed,
    showEngineLines: s.showEngineLines,
    engineEnabled: s.engineEnabled,
    multiPv: s.multiPv,
    analysisDepth: s.analysisDepth,
    analyzeArrows: s.analyzeArrows,
    learnEngine: s.learnEngine,
    explorerBand: s.explorerBand,
  };
}

function persist(s: Settings): void {
  try {
    localStorage.setItem(LS_KEY, JSON.stringify(s));
  } catch {
    /* ignore */
  }
  db.settings.put({ id: 'main', data: { ...s } }).catch(() => undefined);
}

export const useSettings = create<SettingsState>((set, get) => ({
  ...readLocal(),
  set: (key, value) => {
    set({ [key]: value } as Partial<SettingsState>);
    persist(pick(get()));
  },
  reset: () => {
    set({ ...DEFAULT_SETTINGS });
    persist(DEFAULT_SETTINGS);
  },
}));

/** Restore settings from IndexedDB when localStorage was cleared. */
export async function hydrateSettings(): Promise<void> {
  try {
    // localStorage is written synchronously, so when it has data it is at least as new as IndexedDB.
    if (localStorage.getItem(LS_KEY)) return;
  } catch {
    /* fall through to IndexedDB */
  }
  try {
    const row = await db.settings.get('main');
    if (row) useSettings.setState({ ...(row.data as Partial<Settings>) });
  } catch {
    /* IndexedDB unavailable: keep localStorage values */
  }
}
