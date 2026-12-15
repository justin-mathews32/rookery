import Dexie, { type EntityTable } from 'dexie';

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

export class RookeryDB extends Dexie {
  settings!: EntityTable<SettingsRow, 'id'>;
  lessonProgress!: EntityTable<LessonProgressRow, 'openingId'>;
  activity!: EntityTable<ActivityRow, 'day'>;

  constructor() {
    super('rookery');
    // v1: settings only. Later phases add tables with new versions (never edit old ones).
    this.version(1).stores({ settings: 'id' });
    this.version(2).stores({ settings: 'id', lessonProgress: 'openingId', activity: 'day' });
  }
}

export const db = new RookeryDB();
