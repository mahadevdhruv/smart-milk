import type { AppState } from '../store/AppStore';

export interface SyncResult {
  pushed: number;
  pulled: number;
  cursor: number;
  changes: any[];
  error?: string;
}

export async function syncWithApi(state: AppState, baseUrl: string): Promise<SyncResult> {
  const cleanBase = baseUrl.replace(/\/$/, '');
  let pushed = 0;
  let pulled = 0;
  let cursor = Number((state as any).syncCursor || 0);

  // Push outbox
  if (state.outbox.length > 0) {
    const res = await fetch(`${cleanBase}/v1/sync/push`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        changes: state.outbox.map((o: any) => ({ entity: o.entity, op: o.op, payload: o.payload })),
      }),
    });
    if (!res.ok) throw new Error(`push_failed_${res.status}`);
    const body = await res.json();
    pushed = Number(body.applied || 0);
  }

  // Pull remote changes
  const pullRes = await fetch(`${cleanBase}/v1/sync/pull?cursor=${cursor}`);
  if (!pullRes.ok) throw new Error(`pull_failed_${pullRes.status}`);
  const pull = await pullRes.json();
  const changes = Array.isArray(pull.changes) ? pull.changes : [];
  pulled = changes.length;
  if (typeof pull.cursor === 'number') cursor = pull.cursor;

  return { pushed, pulled, cursor, changes };
}

export function applyPulledChanges(state: AppState, changes: any[]): AppState {
  // Minimal merge: upsert by id for known entities. Server is authoritative.
  const s: AppState = JSON.parse(JSON.stringify(state));
  const upsert = (arr: any[], item: any, key = 'id') => {
    const idx = arr.findIndex((x) => x[key] === item[key]);
    if (idx >= 0) arr[idx] = { ...arr[idx], ...item }; else arr.push(item);
  };
  for (const ch of changes) {
    const p = ch.payload;
    if (!p) continue;
    switch (ch.entity) {
      case 'customer': upsert(s.customers, p); break;
      case 'rate_card': upsert(s.rateCards, p); break;
      case 'delivery_entry': upsert(s.deliveryEntries, p); break;
      case 'pause': upsert(s.pauses, p); break;
      case 'payment': upsert(s.payments, p); break;
      case 'bill': upsert(s.bills, p); break;
      case 'adjustment': upsert(s.adjustments, p); break;
      default: break;
    }
  }
  return s;
}
