import type { SQLiteDatabase } from 'expo-sqlite';

const DATABASE_VERSION = 1;

export async function initializeBasketDatabase(db: SQLiteDatabase) {
  await db.execAsync('PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;');

  const version = await db.getFirstAsync<{ user_version: number }>('PRAGMA user_version');
  if (!version) throw new Error('Could not read the local database schema version');
  if (version.user_version > DATABASE_VERSION) {
    throw new Error('The local database was created by a newer version of Shopping Track');
  }
  if (version.user_version === DATABASE_VERSION) return;

  await db.withTransactionAsync(async () => {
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

      PRAGMA user_version = ${DATABASE_VERSION};
    `);
  });
}
