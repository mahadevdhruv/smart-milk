// Shared Phase 1 domain types (portable). Keep in sync with shared/schema.json and shared/domain.md.

export type Lang = 'en' | 'hi' | 'gu';
export type RoundingMode = 'none' | 'nearest_rupee';
export type CustomerRounding = 'inherit' | RoundingMode;
export type DeliveryStatus = 'delivered' | 'skipped' | 'paused';
export type ResolvedStatus = DeliveryStatus | 'planned';
export type BillStatus = 'draft' | 'finalised' | 'void';
export type PaymentMode = 'cash' | 'upi' | 'other';

export interface Vendor {
  id: string;
  name: string;
  businessName: string;
  mobile?: string;
  address?: string;
  upiId?: string;
  language: Lang;
  footer?: string;
}

export interface Customer {
  id: string;
  vendorId: string;
  name: string;
  mobile?: string;
  address?: string;
  defaultQty: number; // litres, 0.25 steps
  weeklySchedule?: Record<number, number>; // 0=Sun..6=Sat
  rounding: CustomerRounding;
  showUpiQr: boolean;
  routeOrder: number;
  startDate?: string; // YYYY-MM-DD
  endDate?: string;
  isArchived: boolean;
  version: number;
  createdAt: string;
  updatedAt: string;
}

export interface RateCard {
  id: string;
  vendorId: string;
  customerId: string;
  rate: number; // per litre
  effectiveFrom: string; // YYYY-MM-DD
  createdAt: string;
}

export interface Pause {
  id: string;
  vendorId: string;
  customerIds: string[];
  startDate: string;
  endDate: string;
  cancelledAt?: string | null;
  note?: string;
  createdAt: string;
}

export interface DeliveryEntry {
  id: string;
  vendorId: string;
  customerId: string;
  deliveryDate: string;
  status: DeliveryStatus;
  qty: number;
  isExtra: boolean;
  note?: string;
  source?: 'manual' | 'auto' | 'import';
  version: number;
  createdAt: string;
  updatedAt: string;
}

export interface BillLine {
  date: string;
  kind: 'regular' | 'extra';
  qty: number;
  rate: number;
  amount: number;
  note?: string;
}

export interface Bill {
  id: string;
  vendorId: string;
  customerId: string;
  periodStart: string;
  periodEnd: string;
  totalQty: number;
  amountDue: number;
  previousBalance: number;
  adjustments: number;
  paymentsInPeriod: number;
  roundingDiff: number;
  amountPayable: number;
  status: BillStatus;
  lines: BillLine[];
  finalisedAt?: string;
  createdAt: string;
  updatedAt: string;
}

export interface Payment {
  id: string;
  vendorId: string;
  customerId: string;
  billId?: string | null;
  amount: number;
  mode: PaymentMode;
  paidOn: string;
  reference?: string;
  createdAt: string;
}

export interface Adjustment {
  id: string;
  vendorId: string;
  customerId: string;
  billId?: string | null;
  month: string; // YYYY-MM (source month)
  targetMonth?: string; // YYYY-MM (month to apply)
  amount: number;
  reason: string;
  appliedToBillId?: string | null;
  createdAt: string;
}

export interface SmartMilkExportV1 {
  meta: { version: 1; vendorId: string; deviceId?: string; timezone?: string; exportedAt?: string };
  vendor: Vendor;
  settings: { theme: 'light' | 'dark'; rounding: RoundingMode; showUpiQr: boolean };
  customers: Customer[];
  rateCards: RateCard[];
  pauses: Pause[];
  deliveryEntries: DeliveryEntry[];
  bills: Bill[];
  payments: Payment[];
  adjustments: Adjustment[];
  outbox?: unknown[];
  conflicts?: unknown[];
  auditLogs?: unknown[];
}
