import { Dexie, type Table } from 'dexie';
import { Sentence, SRSState, PracticeLog, DailyList } from './types';

// Extending the Dexie class provides the schema definition and versioning capabilities.
// Using the named import for Dexie is more robust for TypeScript type resolution and ensures
// that inherited methods like version() are correctly recognized by the compiler.
export class HanListenDB extends Dexie {
  sentences!: Table<Sentence, number>;
  srsStates!: Table<SRSState, number>;
  practiceLogs!: Table<PracticeLog, number>;
  dailyLists!: Table<DailyList, number>;

  constructor() {
    super('HanListenDB');
    // version() is an inherited method from Dexie used to define the database schema.
    // Casting 'this' to Dexie resolves the TypeScript error: "Property 'version' does not exist on type 'HanListenDB'".
    (this as Dexie).version(2).stores({
      sentences: '++id, content, isFavorite, createdAt, practiceCount, failCount',
      srsStates: '++id, sentenceId, nextReviewAt, state',
      practiceLogs: '++id, sentenceId, timestamp',
      dailyLists: '++id, date'
    });
  }
}

export const db = new HanListenDB();