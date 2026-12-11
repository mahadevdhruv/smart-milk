// Portable billing/resolution logic (mirrors shared/domain.md and api/internal/domain).
// Keep behavior identical to the validated MVP.

export type DeliveryStatus = 'delivered' | 'skipped' | 'paused';
export type ResolvedStatus = DeliveryStatus | 'planned';

export interface Customer { id: string; vendorId: string; name: string; defaultQty: number; weeklySchedule?: Record<number, number>; rounding?: 'inherit'|'none'|'nearest_rupee'; startDate?: string; endDate?: string; }
export interface RateCard { customerId: string; rate: number; effectiveFrom: string; }
export interface Pause { customerIds: string[]; startDate: string; endDate: string; cancelledAt?: string | null; }
export interface DeliveryEntry { id: string; customerId: string; deliveryDate: string; status: DeliveryStatus; qty: number; isExtra: boolean; note?: string; }
export interface Bill { id: string; vendorId: string; customerId: string; periodStart: string; periodEnd: string; totalQty: number; amountDue: number; previousBalance: number; adjustments: number; paymentsInPeriod: number; roundingDiff: number; amountPayable: number; status: 'draft'|'finalised'|'void'; lines: BillLine[]; finalisedAt?: string; }
export interface BillLine { date: string; kind: 'regular'|'extra'; qty: number; rate: number; amount: number; note?: string; }
export interface Payment { customerId: string; amount: number; paidOn: string; billId?: string | null; }
export interface Adjustment { customerId: string; month: string; targetMonth?: string; amount: number; appliedToBillId?: string | null; }

const round2 = (v: number) => Math.round((v + Number.EPSILON) * 100) / 100;
const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
const parse = (s: string) => { const [y,m,d]=s.split('-').map(Number); return new Date(y, m-1, d); };
export const monthStart = (m: string) => `${m}-01`;
export const monthEnd = (m: string) => { const [y,mo]=m.split('-').map(Number); return iso(new Date(y, mo, 0)); };
export const daysInMonth = (m: string) => parse(monthEnd(m)).getDate();
export const monthKey = (d: string) => d.slice(0,7);

export function rateFor(cards: RateCard[], customerId: string, date: string) {
  let best = ''; let rate = 0;
  for (const c of cards) if (c.customerId===customerId && c.effectiveFrom<=date && c.effectiveFrom>=best) { best=c.effectiveFrom; rate=c.rate; }
  return rate;
}
export function activePause(pauses: Pause[], customerId: string, date: string) {
  return pauses.find(p => !p.cancelledAt && p.customerIds.includes(customerId) && date>=p.startDate && date<=p.endDate) || null;
}
export function scheduledQty(c: Customer, date: string) {
  const wd = parse(date).getDay();
  const v = c.weeklySchedule?.[wd];
  return round2(v ?? c.defaultQty);
}
export function resolveState(c: Customer, date: string, today: string, entries: DeliveryEntry[], pauses: Pause[]) {
  const reg = entries.find(e => e.customerId===c.id && e.deliveryDate===date && !e.isExtra) || null;
  const extras = entries.filter(e => e.customerId===c.id && e.deliveryDate===date && e.isExtra);
  if (reg) return { status: reg.status as ResolvedStatus, qty: round2(reg.qty), entry: reg, extras, source: 'record' as const };
  if (activePause(pauses, c.id, date)) return { status: 'paused' as ResolvedStatus, qty: 0, entry: null, extras, source: 'pause' as const };
  const planned = date > today || date === today;
  return { status: (planned ? 'planned' : 'delivered') as ResolvedStatus, qty: scheduledQty(c, date), entry: null, extras, source: 'schedule' as const };
}

export function computeBill(input: { customer: Customer; month: string; today: string; entries: DeliveryEntry[]; rateCards: RateCard[]; pauses: Pause[]; payments: Payment[]; bills: Bill[]; adjustments: Adjustment[]; vendorRounding: 'none'|'nearest_rupee'; }) {
  const { customer: c, month } = input;
  const start = monthStart(month); const end = monthEnd(month);
  const lines: BillLine[] = []; let totalQty=0; let amountDue=0;
  for (let day=1; day<=daysInMonth(month); day++) {
    const date = `${month}-${String(day).padStart(2,'0')}`;
    if (c.startDate && date < c.startDate) continue;
    if (c.endDate && date > c.endDate) continue;
    const st = resolveState(c, date, input.today, input.entries, input.pauses);
    const rate = rateFor(input.rateCards, c.id, date);
    if (st.status === 'delivered' && st.qty > 0) {
      const amount = round2(st.qty * rate);
      lines.push({ date, kind:'regular', qty: st.qty, rate, amount });
      totalQty = round2(totalQty + st.qty); amountDue = round2(amountDue + amount);
    }
    for (const ex of st.extras) {
      const amount = round2(ex.qty * rate);
      lines.push({ date, kind:'extra', qty: round2(ex.qty), rate, amount, note: ex.note });
      totalQty = round2(totalQty + ex.qty); amountDue = round2(amountDue + amount);
    }
  }
  const previousBalance = outstandingBefore(c.id, start, input.bills, input.payments);
  const adjustments = round2(input.adjustments.filter(a => a.customerId===c.id && !a.appliedToBillId && (a.targetMonth===month || a.month===month)).reduce((s,a)=>s+a.amount,0));
  const paymentsInPeriod = round2(input.payments.filter(p => p.customerId===c.id && p.paidOn>=start && p.paidOn<=end).reduce((s,p)=>s+p.amount,0));
  let amountPayable = round2(amountDue + previousBalance + adjustments - paymentsInPeriod);
  let roundingDiff = 0;
  const mode = (!c.rounding || c.rounding==='inherit') ? input.vendorRounding : c.rounding;
  if (mode === 'nearest_rupee') { const rounded = Math.round(amountPayable); roundingDiff = round2(rounded - amountPayable); amountPayable = rounded; }
  return { vendorId: c.vendorId, customerId: c.id, periodStart: start, periodEnd: end, totalQty: round2(totalQty), amountDue: round2(amountDue), previousBalance: round2(previousBalance), adjustments, paymentsInPeriod, roundingDiff, amountPayable: round2(amountPayable), status:'draft' as const, lines };
}

export function outstandingBefore(customerId: string, beforeDate: string, bills: Bill[], payments: Payment[]) {
  const finalised = bills.filter(b => b.customerId===customerId && b.status==='finalised' && b.periodEnd < beforeDate).sort((a,b)=>a.periodStart.localeCompare(b.periodStart));
  if (!finalised.length) return round2(-payments.filter(p=>p.customerId===customerId && p.paidOn < beforeDate).reduce((s,p)=>s+p.amount,0));
  const last = finalised[finalised.length-1];
  const after = payments.filter(p=>p.customerId===customerId && p.paidOn > last.periodEnd && p.paidOn < beforeDate).reduce((s,p)=>s+p.amount,0);
  return round2(last.amountPayable - round2(after));
}

export function customerOutstanding(customerId: string, bills: Bill[], payments: Payment[], adjustments: Adjustment[]) {
  const finalised = bills.filter(b=>b.customerId===customerId && b.status==='finalised').sort((a,b)=>a.periodStart.localeCompare(b.periodStart));
  const last = finalised[finalised.length-1];
  const base = last ? last.amountPayable : 0;
  const after = last ? payments.filter(p=>p.customerId===customerId && p.paidOn > last.periodEnd).reduce((s,p)=>s+p.amount,0)
                     : payments.filter(p=>p.customerId===customerId).reduce((s,p)=>s+p.amount,0);
  const pendingAdj = adjustments.filter(a=>a.customerId===customerId && !a.appliedToBillId).reduce((s,a)=>s+a.amount,0);
  return round2(base - round2(after) + round2(pendingAdj));
}
