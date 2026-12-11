import { drizzle } from 'drizzle-orm/expo-sqlite';
import { openDatabaseSync } from 'expo-sqlite';
import * as schema from './schema';

// Expo SQLite local DB (offline-first). Run migrations on app start.
export const sqlite = openDatabaseSync('smartmilk.db');
export const db = drizzle(sqlite, { schema });

// TODO: add migration runner (drizzle migrations or SQL bootstrap) and seed/import from SmartMilkExportV1.
