import { sqlite } from './client';

const SQL = `
PRAGMA journal_mode = WAL;
CREATE TABLE IF NOT EXISTS app_state (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  payload TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS customers (
  id TEXT PRIMARY KEY NOT NULL,
  vendor_id TEXT NOT NULL,
  name TEXT NOT NULL,
  mobile TEXT,
  address TEXT,
  default_qty REAL NOT NULL DEFAULT 1,
  weekly_schedule TEXT,
  rounding TEXT NOT NULL DEFAULT 'inherit',
  show_upi_qr INTEGER NOT NULL DEFAULT 1,
  route_order INTEGER NOT NULL DEFAULT 0,
  start_date TEXT,
  end_date TEXT,
  is_archived INTEGER NOT NULL DEFAULT 0,
  version INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS rate_cards (
  id TEXT PRIMARY KEY NOT NULL,
  vendor_id TEXT NOT NULL,
  customer_id TEXT NOT NULL,
  rate REAL NOT NULL,
  effective_from TEXT NOT NULL,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS pauses (
  id TEXT PRIMARY KEY NOT NULL,
  vendor_id TEXT NOT NULL,
  customer_ids TEXT NOT NULL,
  start_date TEXT NOT NULL,
  end_date TEXT NOT NULL,
  cancelled_at TEXT,
  note TEXT,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS delivery_entries (
  id TEXT PRIMARY KEY NOT NULL,
  vendor_id TEXT NOT NULL,
  customer_id TEXT NOT NULL,
  delivery_date TEXT NOT NULL,
  status TEXT NOT NULL,
  qty REAL NOT NULL DEFAULT 0,
  is_extra INTEGER NOT NULL DEFAULT 0,
  note TEXT,
  source TEXT NOT NULL DEFAULT 'manual',
  version INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_delivery_customer_date ON delivery_entries(customer_id, delivery_date);

CREATE TABLE IF NOT EXISTS bills (
  id TEXT PRIMARY KEY NOT NULL,
  vendor_id TEXT NOT NULL,
  customer_id TEXT NOT NULL,
  period_start TEXT NOT NULL,
  period_end TEXT NOT NULL,
  total_qty REAL NOT NULL DEFAULT 0,
  amount_due REAL NOT NULL DEFAULT 0,
  previous_balance REAL NOT NULL DEFAULT 0,
  adjustments REAL NOT NULL DEFAULT 0,
  payments_in_period REAL NOT NULL DEFAULT 0,
  rounding_diff REAL NOT NULL DEFAULT 0,
  amount_payable REAL NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'draft',
  lines TEXT NOT NULL,
  finalised_at TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS payments (
  id TEXT PRIMARY KEY NOT NULL,
  vendor_id TEXT NOT NULL,
  customer_id TEXT NOT NULL,
  bill_id TEXT,
  amount REAL NOT NULL,
  mode TEXT NOT NULL DEFAULT 'cash',
  paid_on TEXT NOT NULL,
  reference TEXT,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS adjustments (
  id TEXT PRIMARY KEY NOT NULL,
  vendor_id TEXT NOT NULL,
  customer_id TEXT NOT NULL,
  bill_id TEXT,
  source_month TEXT,
  target_month TEXT,
  amount REAL NOT NULL,
  reason TEXT NOT NULL,
  applied_to_bill_id TEXT,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS outbox (
  id TEXT PRIMARY KEY NOT NULL,
  entity TEXT NOT NULL,
  entity_id TEXT NOT NULL,
  op TEXT NOT NULL,
  payload TEXT NOT NULL,
  created_at TEXT NOT NULL,
  attempts INTEGER NOT NULL DEFAULT 0
);
`;

let bootstrapped = false;

export function bootstrapDb() {
  if (bootstrapped) return;
  sqlite.execSync(SQL);
  bootstrapped = true;
}
