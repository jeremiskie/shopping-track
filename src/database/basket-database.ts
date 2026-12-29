import type { SQLiteDatabase } from 'expo-sqlite';

const DATABASE_VERSION = 4;

export async function initializeBasketDatabase(db: SQLiteDatabase) {
  await db.execAsync('PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;');

  const version = await db.getFirstAsync<{ user_version: number }>('PRAGMA user_version');
  if (!version) throw new Error('Could not read the local database schema version');
  if (version.user_version > DATABASE_VERSION) {
    throw new Error('The local database was created by a newer version of Shopping Track');
  }
  if (version.user_version === DATABASE_VERSION) return;

  await db.withTransactionAsync(async () => {
    if (version.user_version < 1) {
      await db.execAsync(`
        CREATE TABLE IF NOT EXISTS baskets (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          sort_order INTEGER NOT NULL,
          product TEXT NOT NULL DEFAULT '',
          price TEXT NOT NULL DEFAULT '',
          quantity TEXT NOT NULL DEFAULT '',
          size TEXT NOT NULL DEFAULT '',
          unit TEXT NOT NULL DEFAULT 'ml',
          size_category TEXT NOT NULL DEFAULT 'food'
        );

        CREATE TABLE IF NOT EXISTS basket_items (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          basket_id INTEGER NOT NULL REFERENCES baskets(id) ON DELETE CASCADE,
          sort_order INTEGER NOT NULL,
          product TEXT NOT NULL,
          price TEXT NOT NULL DEFAULT '',
          quantity TEXT NOT NULL DEFAULT '',
          size TEXT NOT NULL DEFAULT '',
          unit TEXT NOT NULL DEFAULT 'ml',
          size_category TEXT NOT NULL DEFAULT 'food'
        );

        CREATE INDEX IF NOT EXISTS basket_items_parent_order
          ON basket_items (basket_id, sort_order);
      `);
    }

    if (version.user_version < 2) {
      await db.execAsync(`
        ALTER TABLE baskets ADD COLUMN created_at TEXT NOT NULL DEFAULT '';
        UPDATE baskets
        SET created_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
        WHERE created_at = '';
      `);
    }

    if (version.user_version < 3) {
      await db.execAsync(`
        CREATE TABLE notes (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          sort_order INTEGER NOT NULL,
          updated_at TEXT NOT NULL
        );

        CREATE TABLE note_items (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          note_id INTEGER NOT NULL REFERENCES notes(id) ON DELETE CASCADE,
          sort_order INTEGER NOT NULL,
          content TEXT NOT NULL
        );

        CREATE INDEX note_items_parent_order
          ON note_items (note_id, sort_order);
      `);
    }

    if (version.user_version < 4) {
      await db.execAsync(`
        ALTER TABLE note_items ADD COLUMN quantity TEXT NOT NULL DEFAULT '';
      `);
    }

    await db.execAsync(`PRAGMA user_version = ${DATABASE_VERSION}`);
  });
}
