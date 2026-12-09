import type { SQLiteDatabase } from 'expo-sqlite';
import { initialSchema } from './migrations/001_initial';

const CURRENT_VERSION = 1;

export async function initializeDatabase(db: SQLiteDatabase): Promise<void> {
  // Les clés étrangères sont activées pour chaque connexion SQLite.
  await db.execAsync('PRAGMA foreign_keys = ON;');
  const row = await db.getFirstAsync<{ user_version: number }>('PRAGMA user_version');
  const version = row?.user_version ?? 0;
  if (version > CURRENT_VERSION) {
    throw new Error('Cette base a été créée par une version plus récente de l’application.');
  }
  if (version < 1) {
    // Au démarrage aucune autre requête n'utilise cette connexion : la migration
    // et son numéro de version sont validés ou annulés ensemble.
    await db.withTransactionAsync(async () => {
      await db.execAsync(initialSchema);
      await db.execAsync('PRAGMA user_version = 1;');
    });
  }
}
