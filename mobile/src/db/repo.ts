import { sqlite } from './client';
import { bootstrapDb } from './bootstrap';
import type { AppState } from '../store/AppStore';

export function loadAppState(): AppState | null {
  bootstrapDb();
  const row = sqlite.getFirstSync<{ payload: string }>('SELECT payload FROM app_state WHERE id = 1');
  if (!row?.payload) return null;
  try {
    return JSON.parse(row.payload) as AppState;
  } catch {
    return null;
  }
}

export function saveAppState(state: AppState) {
  bootstrapDb();
  const payload = JSON.stringify(state);
  const now = new Date().toISOString();
  sqlite.runSync(
    `INSERT INTO app_state (id, payload, updated_at) VALUES (1, ?, ?)
     ON CONFLICT(id) DO UPDATE SET payload=excluded.payload, updated_at=excluded.updated_at`,
    [payload, now]
  );
}

export function clearOutbox(ids: string[]) {
  bootstrapDb();
  if (!ids.length) return;
  const marks = ids.map(() => '?').join(',');
  sqlite.runSync(`DELETE FROM outbox WHERE id IN (${marks})`, ids);
}

export function enqueueOutbox(item: { id: string; entity: string; entityId: string; op: string; payload: unknown; createdAt: string; attempts?: number }) {
  bootstrapDb();
  sqlite.runSync(
    `INSERT OR REPLACE INTO outbox (id, entity, entity_id, op, payload, created_at, attempts) VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [item.id, item.entity, item.entityId, item.op, JSON.stringify(item.payload ?? null), item.createdAt, item.attempts ?? 0]
  );
}
