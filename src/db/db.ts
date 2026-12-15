import Dexie, { type EntityTable } from 'dexie';

export interface SettingsRow {
  id: 'main';
  data: Record<string, unknown>;
}

export class RookeryDB extends Dexie {
  settings!: EntityTable<SettingsRow, 'id'>;

  constructor() {
    super('rookery');
    // v1: settings only. Later phases add tables with new versions (never edit old ones).
    this.version(1).stores({ settings: 'id' });
  }
}

export const db = new RookeryDB();
