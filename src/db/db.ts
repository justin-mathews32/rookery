import Dexie, { type EntityTable } from 'dexie';
import type { SavedGame } from '@/lib/play/game';
import type { StoredPosition } from '@/lib/review/build';
import type { SrsCard } from '@/lib/srs/scheduler';

export interface SettingsRow {
  id: 'main';
  data: Record<string, unknown>;
}

export interface LessonProgressRow {
  openingId: string;
  /** Lines (leaf paths, SAN joined by spaces) the learner has seen to the end. */
  leaves: string[];
  updatedAt: number;
}

export interface ActivityRow {
  /** Local calendar day, YYYY-MM-DD. */
  day: string;
  lessons: number;
  drills: number;
  games: number;
  reviews: number;
}

export interface DrillSessionRow {
  id?: number;
  startedAt: number;
  finishedAt: number;
  type: string;
  title: string;
  items: number;
  accuracy: number;
  linesMastered: number;
  seconds: number;
}

export interface MistakeRow {
  id?: number;
  openingId: string;
  /** Half-move number of the position where the mistake happened. */
  ply: number;
  wrong: string;
  correct: string;
  at: number;
}

export interface ExplorerCacheRow {
  key: string;
  data: import('@/lib/explorer/types').ExplorerData;
  fetchedAt: number;
}

export type SavedPositionRow = import('@/lib/explore/saved').SavedPosition;

export interface ReviewRow {
  gameId: number;
  depth: number;
  positions: StoredPosition[];
  createdAt: number;
}

export class RookeryDB extends Dexie {
  settings!: EntityTable<SettingsRow, 'id'>;
  lessonProgress!: EntityTable<LessonProgressRow, 'openingId'>;
  activity!: EntityTable<ActivityRow, 'day'>;
  srsCards!: EntityTable<SrsCard, 'id'>;
  drillSessions!: EntityTable<DrillSessionRow, 'id'>;
  mistakes!: EntityTable<MistakeRow, 'id'>;
  games!: EntityTable<SavedGame, 'id'>;
  reviews!: EntityTable<ReviewRow, 'gameId'>;
  explorerCache!: EntityTable<ExplorerCacheRow, 'key'>;
  savedPositions!: EntityTable<SavedPositionRow, 'epd'>;

  constructor() {
    super('rookery');
    // v1: settings only. Later phases add tables with new versions (never edit old ones).
    this.version(1).stores({ settings: 'id' });
    this.version(2).stores({ settings: 'id', lessonProgress: 'openingId', activity: 'day' });
    this.version(3).stores({
      settings: 'id',
      lessonProgress: 'openingId',
      activity: 'day',
      srsCards: 'id, openingId, due',
      drillSessions: '++id, startedAt',
      mistakes: '++id, openingId, at',
    });
    this.version(4).stores({
      settings: 'id',
      lessonProgress: 'openingId',
      activity: 'day',
      srsCards: 'id, openingId, due',
      drillSessions: '++id, startedAt',
      mistakes: '++id, openingId, at',
      games: '++id, finishedAt, botLevel, openingId',
    });
    this.version(5).stores({
      settings: 'id',
      lessonProgress: 'openingId',
      activity: 'day',
      srsCards: 'id, openingId, due',
      drillSessions: '++id, startedAt',
      mistakes: '++id, openingId, at',
      games: '++id, finishedAt, botLevel, openingId',
      reviews: 'gameId',
    });
    this.version(6).stores({
      settings: 'id',
      lessonProgress: 'openingId',
      activity: 'day',
      srsCards: 'id, openingId, due',
      drillSessions: '++id, startedAt',
      mistakes: '++id, openingId, at',
      games: '++id, finishedAt, botLevel, openingId',
      reviews: 'gameId',
      explorerCache: 'key, fetchedAt',
    });
    this.version(7).stores({
      settings: 'id',
      lessonProgress: 'openingId',
      activity: 'day',
      srsCards: 'id, openingId, due',
      drillSessions: '++id, startedAt',
      mistakes: '++id, openingId, at',
      games: '++id, finishedAt, botLevel, openingId',
      reviews: 'gameId',
      explorerCache: 'key, fetchedAt',
      savedPositions: 'epd, addedAt',
    });
  }
}

export const db = new RookeryDB();
