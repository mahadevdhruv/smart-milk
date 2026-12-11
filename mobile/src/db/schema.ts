import { sqliteTable, text, integer, real } from 'drizzle-orm/sqlite-core';

// SQLite mirror of Phase 1 domain (offline-first local source of truth).
export const customers = sqliteTable('customers', {
  id: text('id').primaryKey(),
  vendorId: text('vendor_id').notNull(),
  name: text('name').notNull(),
  mobile: text('mobile'),
  address: text('address'),
  defaultQty: real('default_qty').notNull().default(1),
  weeklySchedule: text('weekly_schedule', { mode: 'json' }).$type<Record<number, number>>(),
  rounding: text('rounding').notNull().default('inherit'),
  showUpiQr: integer('show_upi_qr', { mode: 'boolean' }).notNull().default(true),
  routeOrder: integer('route_order').notNull().default(0),
  startDate: text('start_date'),
  endDate: text('end_date'),
  isArchived: integer('is_archived', { mode: 'boolean' }).notNull().default(false),
  version: integer('version').notNull().default(1),
  createdAt: text('created_at').notNull(),
  updatedAt: text('updated_at').notNull(),
});

export const rateCards = sqliteTable('rate_cards', {
  id: text('id').primaryKey(),
  vendorId: text('vendor_id').notNull(),
  customerId: text('customer_id').notNull(),
  rate: real('rate').notNull(),
  effectiveFrom: text('effective_from').notNull(),
  createdAt: text('created_at').notNull(),
});

export const pauses = sqliteTable('pauses', {
  id: text('id').primaryKey(),
  vendorId: text('vendor_id').notNull(),
  customerIds: text('customer_ids', { mode: 'json' }).$type<string[]>().notNull(),
  startDate: text('start_date').notNull(),
  endDate: text('end_date').notNull(),
  cancelledAt: text('cancelled_at'),
  note: text('note'),
  createdAt: text('created_at').notNull(),
});

export const deliveryEntries = sqliteTable('delivery_entries', {
  id: text('id').primaryKey(),
  vendorId: text('vendor_id').notNull(),
  customerId: text('customer_id').notNull(),
  deliveryDate: text('delivery_date').notNull(),
  status: text('status').notNull(), // delivered|skipped|paused
  qty: real('qty').notNull().default(0),
  isExtra: integer('is_extra', { mode: 'boolean' }).notNull().default(false),
  note: text('note'),
  source: text('source').notNull().default('manual'),
  version: integer('version').notNull().default(1),
  createdAt: text('created_at').notNull(),
  updatedAt: text('updated_at').notNull(),
});

export const bills = sqliteTable('bills', {
  id: text('id').primaryKey(),
  vendorId: text('vendor_id').notNull(),
  customerId: text('customer_id').notNull(),
  periodStart: text('period_start').notNull(),
  periodEnd: text('period_end').notNull(),
  totalQty: real('total_qty').notNull().default(0),
  amountDue: real('amount_due').notNull().default(0),
  previousBalance: real('previous_balance').notNull().default(0),
  adjustments: real('adjustments').notNull().default(0),
  paymentsInPeriod: real('payments_in_period').notNull().default(0),
  roundingDiff: real('rounding_diff').notNull().default(0),
  amountPayable: real('amount_payable').notNull().default(0),
  status: text('status').notNull().default('draft'),
  lines: text('lines', { mode: 'json' }).$type<any[]>().notNull(),
  finalisedAt: text('finalised_at'),
  createdAt: text('created_at').notNull(),
  updatedAt: text('updated_at').notNull(),
});

export const payments = sqliteTable('payments', {
  id: text('id').primaryKey(),
  vendorId: text('vendor_id').notNull(),
  customerId: text('customer_id').notNull(),
  billId: text('bill_id'),
  amount: real('amount').notNull(),
  mode: text('mode').notNull().default('cash'),
  paidOn: text('paid_on').notNull(),
  reference: text('reference'),
  createdAt: text('created_at').notNull(),
});

export const adjustments = sqliteTable('adjustments', {
  id: text('id').primaryKey(),
  vendorId: text('vendor_id').notNull(),
  customerId: text('customer_id').notNull(),
  billId: text('bill_id'),
  sourceMonth: text('source_month'),
  targetMonth: text('target_month'),
  amount: real('amount').notNull(),
  reason: text('reason').notNull(),
  appliedToBillId: text('applied_to_bill_id'),
  createdAt: text('created_at').notNull(),
});

export const outbox = sqliteTable('outbox', {
  id: text('id').primaryKey(),
  entity: text('entity').notNull(),
  entityId: text('entity_id').notNull(),
  op: text('op').notNull(), // upsert|delete
  payload: text('payload', { mode: 'json' }).$type<unknown>().notNull(),
  createdAt: text('created_at').notNull(),
  attempts: integer('attempts').notNull().default(0),
});
