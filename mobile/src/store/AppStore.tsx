import React, { createContext, useContext, useEffect, useMemo, useReducer, useRef } from 'react';
import { Pressable, Text, useColorScheme, View } from 'react-native';
import { computeBill, customerOutstanding, resolveState, scheduledQty, monthKey, monthStart } from '../domain/billing';
import { todayIso, uid } from '../lib/format';
import { loadAppState, saveAppState } from '../db/repo';
import { colors } from '../theme/tokens';
import { ensureNameI18n, translate } from '../i18n';

type Status = 'delivered' | 'skipped' | 'paused';
export type BillFormat = 'modern' | 'traditional';
type AnyObj = any;

export interface AppState {
  meta: { version: 1; vendorId: string; deviceId: string; timezone: string };
  vendor: { id: string; name: string; businessName: string; mobile: string; address: string; upiId: string; language: 'en' | 'hi' | 'gu'; footer: string };
  settings: { theme: 'light' | 'dark'; rounding: 'none' | 'nearest_rupee'; showUpiQr: boolean; offlineSimulated: boolean; seenWelcome?: boolean; billFormat?: BillFormat };
  customers: AnyObj[]; rateCards: AnyObj[]; pauses: AnyObj[]; deliveryEntries: AnyObj[]; bills: AnyObj[]; payments: AnyObj[]; adjustments: AnyObj[]; outbox: AnyObj[];
  lastSyncAt: string | null;
  syncCursor: number;
  /** Transient user message (e.g. "bill locked"); never persisted. */
  flash: string | null;
}

export function seedState(): AppState {
  const vendorId = uid();
  const s: AppState = {
    meta: { version: 1, vendorId, deviceId: uid(), timezone: 'Asia/Kolkata' },
    vendor: { id: vendorId, name: 'Ketan Patel', businessName: 'Patel Dudh Seva', mobile: '+91 9427149323', address: 'Sphere, Gujarat', upiId: 'patel@upi', language: 'en', footer: 'Thank you for your trust.' },
    settings: { theme: 'light', rounding: 'nearest_rupee', showUpiQr: true, offlineSimulated: false, seenWelcome: false, billFormat: 'modern' },
    customers: [], rateCards: [], pauses: [], deliveryEntries: [], bills: [], payments: [], adjustments: [], outbox: [], lastSyncAt: null, syncCursor: 0,
    flash: null,
  };
  const names = ['Asha Patel', 'Meena Shah', 'Ravi Joshi'];
  const qtys = [1, 1.5, 2];
  names.forEach((name, i) => {
    const id = uid();
    const cust = ensureNameI18n({ id, vendorId, name, mobile: i % 2 === 0 ? '+91 9714741372' : '+91 9427149323', address: ['Gandhi Nagar', 'Nehru Nagar', 'Old City'][i], defaultQty: qtys[i], weeklySchedule: { 0: qtys[i] + 0.25 }, rounding: 'inherit', showUpiQr: true, routeOrder: i + 1, startDate: '2026-01-01', isArchived: false, version: 1, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() });
    s.customers.push(cust);
    s.rateCards.push({ id: uid(), vendorId, customerId: id, rate: 60, effectiveFrom: '2026-01-01', createdAt: new Date().toISOString() });
  });
  return s;
}

type Action =
  | { type: 'hydrate'; payload: AppState }
  | { type: 'mark'; customerId: string; date: string; status: Status; qty: number }
  | { type: 'addExtra'; customerId: string; date: string; qty: number; note?: string }
  | { type: 'addCustomer'; payload: any }
  | { type: 'updateCustomer'; id: string; patch: any }
  | { type: 'archiveCustomer'; id: string; archived: boolean }
  | { type: 'addRate'; customerId: string; rate: number; effectiveFrom: string }
  | { type: 'addPayment'; payload: any }
  | { type: 'addPause'; payload: { customerIds: string[]; startDate: string; endDate: string; note?: string } }
  | { type: 'cancelPause'; pauseId: string }
  | { type: 'generateBills'; month: string; today: string }
  | { type: 'finaliseBill'; billId: string; today: string }
  | { type: 'setLang'; lang: 'en' | 'hi' | 'gu' }
  | { type: 'setBillFormat'; format: BillFormat }
  | { type: 'markWelcomeSeen' }
  | { type: 'toggleOffline' }
  | { type: 'markSynced'; ids: string[]; at: string; cursor: number }
  | { type: 'clearFlash' }
  | { type: 'importData'; payload: any };

function round2(n: number) { return Math.round((n + Number.EPSILON) * 100) / 100; }

/** '2026-12' -> '2027-01'. Corrections in a finalised month land on the next bill. */
function nextMonth(month: string) {
  const [y, m] = month.split('-').map(Number);
  return m === 12 ? `${y + 1}-01` : `${y}-${String(m + 1).padStart(2, '0')}`;
}

/** Rate card in force for a customer on a date. */
function rateForDate(rateCards: any[], customerId: string, date: string) {
  let best = '';
  let rate = 0;
  for (const rc of rateCards) {
    if (rc.customerId === customerId && rc.effectiveFrom <= date && rc.effectiveFrom >= best) { best = rc.effectiveFrom; rate = rc.rate; }
  }
  return rate;
}

const lockedMsg = (lang: 'en' | 'hi' | 'gu') => translate(lang, 'msg.locked');
const lockedNoChangeMsg = (lang: 'en' | 'hi' | 'gu') => translate(lang, 'msg.lockedNoChange');

function reducer(state: AppState, action: Action): AppState {
  if (action.type === 'hydrate') {
    // Older saves predate the welcome flag; treat them as already seen.
    const settings = {
      ...action.payload.settings,
      seenWelcome: action.payload.settings?.seenWelcome ?? true,
      billFormat: action.payload.settings?.billFormat === 'traditional' ? 'traditional' as const : 'modern' as const,
    };
    return { ...action.payload, settings };
  }
  const s: AppState = JSON.parse(JSON.stringify(state)); // simple immutable update for scaffold
  const push = (entity: string, entityId: string, op: string, payload: any) => { s.outbox.push({ id: uid(), entity, entityId, op, payload, createdAt: new Date().toISOString(), attempts: 0 }); };
  switch (action.type) {
    case 'mark': {
      const existing = s.deliveryEntries.find((e: any) => e.customerId === action.customerId && e.deliveryDate === action.date && !e.isExtra);
      const month = monthKey(action.date);
      const bill = s.bills.find((b: any) => b.customerId === action.customerId && b.periodStart === monthStart(month) && b.status === 'finalised');
      if (bill) {
        // Finalised month: keep history as-is, book the money delta on the next bill.
        if (!existing) {
          const e = { id: uid(), vendorId: s.meta.vendorId, customerId: action.customerId, deliveryDate: action.date, status: action.status, qty: round2(action.qty), isExtra: false, note: '', source: 'manual', version: 1, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() };
          s.deliveryEntries.push(e); push('delivery_entry', e.id, 'upsert', e);
        }
        const rate = rateForDate(s.rateCards, action.customerId, action.date);
        const beforeAmt = existing && existing.status === 'delivered' ? round2(existing.qty * rate) : 0;
        const afterAmt = action.status === 'delivered' ? round2(action.qty * rate) : 0;
        const diff = round2(afterAmt - beforeAmt);
        const statusChanged = existing ? existing.status !== action.status : action.status !== 'skipped';
        if (diff !== 0 || statusChanged) {
          const adj = { id: uid(), vendorId: s.meta.vendorId, customerId: action.customerId, billId: bill.id, month, targetMonth: nextMonth(month), amount: diff, reason: `Correction for ${action.date}`, appliedToBillId: null, createdAt: new Date().toISOString() };
          s.adjustments.push(adj); push('adjustment', adj.id, 'upsert', adj);
          s.flash = lockedMsg(s.vendor.language);
        } else {
          s.flash = lockedNoChangeMsg(s.vendor.language);
        }
        return s;
      }
      if (existing) {
        existing.status = action.status; existing.qty = round2(action.qty); existing.version = (existing.version || 1) + 1; existing.updatedAt = new Date().toISOString(); push('delivery_entry', existing.id, 'upsert', existing);
      } else {
        const e = { id: uid(), vendorId: s.meta.vendorId, customerId: action.customerId, deliveryDate: action.date, status: action.status, qty: round2(action.qty), isExtra: false, note: '', source: 'manual', version: 1, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() };
        s.deliveryEntries.push(e); push('delivery_entry', e.id, 'upsert', e);
      }
      return s;
    }
    case 'addExtra': {
      const e = { id: uid(), vendorId: s.meta.vendorId, customerId: action.customerId, deliveryDate: action.date, status: 'delivered', qty: round2(action.qty), isExtra: true, note: action.note || '', source: 'manual', version: 1, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() };
      s.deliveryEntries.push(e); push('delivery_entry', e.id, 'upsert', e);
      const month = monthKey(action.date);
      const bill = s.bills.find((b: any) => b.customerId === action.customerId && b.periodStart === monthStart(month) && b.status === 'finalised');
      if (bill) {
        const rate = rateForDate(s.rateCards, action.customerId, action.date);
        const adj = { id: uid(), vendorId: s.meta.vendorId, customerId: action.customerId, billId: bill.id, month, targetMonth: nextMonth(month), amount: round2(action.qty * rate), reason: `Extra delivery on ${action.date} after finalisation (${action.qty} L)`, appliedToBillId: null, createdAt: new Date().toISOString() };
        s.adjustments.push(adj); push('adjustment', adj.id, 'upsert', adj);
        s.flash = lockedMsg(s.vendor.language);
      }
      return s;
    }
    case 'addCustomer': {
      const c = { id: uid(), vendorId: s.meta.vendorId, rounding: 'inherit', showUpiQr: true, routeOrder: s.customers.length + 1, startDate: todayIso(), isArchived: false, version: 1, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString(), ...action.payload };
      s.customers.push(c); push('customer', c.id, 'upsert', c);
      if (action.payload.rate != null) { const rc = { id: uid(), vendorId: s.meta.vendorId, customerId: c.id, rate: Number(action.payload.rate), effectiveFrom: action.payload.effectiveFrom || todayIso(), createdAt: new Date().toISOString() }; s.rateCards.push(rc); push('rate_card', rc.id, 'upsert', rc); }
      return s;
    }
    case 'updateCustomer': {
      const c = s.customers.find((x: any) => x.id === action.id); if (!c) return s;
      Object.assign(c, action.patch, { updatedAt: new Date().toISOString(), version: (c.version || 1) + 1 });
      push('customer', c.id, 'upsert', c); return s;
    }
    case 'archiveCustomer': {
      const c = s.customers.find((x: any) => x.id === action.id); if (!c) return s;
      c.isArchived = action.archived; c.updatedAt = new Date().toISOString(); c.version = (c.version || 1) + 1;
      push('customer', c.id, 'upsert', c); return s;
    }
    case 'addRate': {
      const rc = { id: uid(), vendorId: s.meta.vendorId, customerId: action.customerId, rate: round2(Number(action.rate)), effectiveFrom: action.effectiveFrom, createdAt: new Date().toISOString() };
      s.rateCards = s.rateCards.filter((r: any) => !(r.customerId === rc.customerId && r.effectiveFrom === rc.effectiveFrom));
      s.rateCards.push(rc); push('rate_card', rc.id, 'upsert', rc); return s;
    }
    case 'addPayment': { const p = { id: uid(), vendorId: s.meta.vendorId, createdAt: new Date().toISOString(), ...action.payload, amount: round2(Number(action.payload.amount)) }; s.payments.push(p); push('payment', p.id, 'upsert', p); return s; }
    case 'addPause': { const p = { id: uid(), vendorId: s.meta.vendorId, customerIds: action.payload.customerIds, startDate: action.payload.startDate, endDate: action.payload.endDate, note: action.payload.note || '', cancelledAt: null, createdAt: new Date().toISOString() }; s.pauses.push(p); push('pause', p.id, 'upsert', p); return s; }
    case 'cancelPause': { const p = s.pauses.find((x: any) => x.id === action.pauseId); if (p) { p.cancelledAt = new Date().toISOString(); push('pause', p.id, 'upsert', p); } return s; }
    case 'generateBills': {
      for (const c of s.customers.filter((x: any) => !x.isArchived)) {
        const existing = s.bills.find((b: any) => b.customerId === c.id && b.periodStart === monthStart(action.month) && b.status !== 'void');
        const calc = computeBill({ customer: c, month: action.month, today: action.today, entries: s.deliveryEntries, rateCards: s.rateCards, pauses: s.pauses, payments: s.payments, bills: s.bills, adjustments: s.adjustments, vendorRounding: s.settings.rounding });
        if (existing) { if (existing.status === 'finalised') continue; Object.assign(existing, calc, { updatedAt: new Date().toISOString() }); push('bill', existing.id, 'upsert', existing); }
        else { const b = { id: uid(), ...calc, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() }; s.bills.push(b); push('bill', b.id, 'upsert', b); }
      }
      return s;
    }
    case 'finaliseBill': {
      const b = s.bills.find((x: any) => x.id === action.billId); if (!b || b.status === 'finalised') return s;
      const c = s.customers.find((x: any) => x.id === b.customerId); if (!c) return s;
      const calc = computeBill({ customer: c, month: monthKey(b.periodStart), today: action.today, entries: s.deliveryEntries, rateCards: s.rateCards, pauses: s.pauses, payments: s.payments, bills: s.bills, adjustments: s.adjustments, vendorRounding: s.settings.rounding });
      Object.assign(b, calc, { status: 'finalised', finalisedAt: new Date().toISOString(), updatedAt: new Date().toISOString() });
      s.adjustments.forEach((a: any) => {
        if (a.customerId === b.customerId && a.targetMonth === monthKey(b.periodStart) && !a.appliedToBillId) {
          a.appliedToBillId = b.id;
          push('adjustment', a.id, 'upsert', a);
        }
      });
      push('bill', b.id, 'upsert', b); return s;
    }
    case 'clearFlash': s.flash = null; return s;
    case 'setLang': s.vendor.language = action.lang; return s;
    case 'setBillFormat': s.settings.billFormat = action.format; return s;
    case 'markWelcomeSeen': s.settings.seenWelcome = true; return s;
    case 'toggleOffline': s.settings.offlineSimulated = !s.settings.offlineSimulated; return s;
    case 'markSynced': {
      const set = new Set(action.ids);
      s.outbox = s.outbox.filter((o: any) => !set.has(o.id));
      s.lastSyncAt = action.at;
      s.syncCursor = action.cursor;
      return s;
    }
    case 'importData': {
      const p = action.payload || {};
      // Merge import (SmartMilkExportV1-shaped) into local state.
      const merge = (arr: any[], incoming: any[], key='id') => {
        const by = new Map(arr.map((x:any)=>[x[key], x]));
        for (const it of incoming || []) { if (!it?.[key]) continue; by.set(it[key], { ...(by.get(it[key])||{}), ...it }); }
        return Array.from(by.values());
      };
      if (p.vendor) s.vendor = { ...s.vendor, ...p.vendor };
      if (p.settings) s.settings = { ...s.settings, ...p.settings };
      if (Array.isArray(p.customers)) s.customers = merge(s.customers, p.customers);
      if (Array.isArray(p.rateCards)) s.rateCards = merge(s.rateCards, p.rateCards);
      if (Array.isArray(p.pauses)) s.pauses = merge(s.pauses, p.pauses);
      if (Array.isArray(p.deliveryEntries)) s.deliveryEntries = merge(s.deliveryEntries, p.deliveryEntries);
      if (Array.isArray(p.bills)) s.bills = merge(s.bills, p.bills);
      if (Array.isArray(p.payments)) s.payments = merge(s.payments, p.payments);
      if (Array.isArray(p.adjustments)) s.adjustments = merge(s.adjustments, p.adjustments);
      return s;
    }
    default: return s;
  }
}

const Ctx = createContext<{ state: AppState; dispatch: React.Dispatch<Action>; derived: any; hydrated: boolean } | null>(null);
export function AppStoreProvider({ children }: { children: React.ReactNode }) {
  const [state, dispatch] = useReducer(reducer, undefined, seedState);
  const hydrated = useRef(false);
  const [ready, setReady] = React.useState(false);
  const scheme = useColorScheme();
  const c = colors(scheme === 'dark' ? 'dark' : 'light');

  useEffect(() => {
    try {
      const saved = loadAppState();
      if (saved && saved.meta?.version === 1) {
        const customers = (saved.customers || []).map((c: any) => ensureNameI18n({ ...c }));
        dispatch({ type: 'hydrate', payload: { ...saved, customers, flash: null } });
      }
    } catch {
      // ignore - fall back to seeded state
    } finally {
      hydrated.current = true;
      setReady(true);
    }
  }, []);

  useEffect(() => {
    if (!hydrated.current) return;
    try {
      // Flash messages are transient UI state, not app data.
      const { flash, ...persisted } = state;
      saveAppState(persisted as AppState);
    } catch { /* ignore persistence errors in scaffold */ }
  }, [state]);

  useEffect(() => {
    if (!state.flash) return;
    const timer = setTimeout(() => dispatch({ type: 'clearFlash' }), 4500);
    return () => clearTimeout(timer);
  }, [state.flash]);

  const derived = useMemo(() => ({
    activeCustomers: state.customers.filter((c: any) => !c.isArchived).sort((a: any, b: any) => (a.routeOrder || 0) - (b.routeOrder || 0)),
    resolve: (c: any, date: string) => resolveState(c, date, todayIso(), state.deliveryEntries, state.pauses),
    scheduledQty: (c: any, date: string) => scheduledQty(c, date),
    outstanding: (id: string) => customerOutstanding(id, state.bills, state.payments, state.adjustments),
    billsForMonth: (month: string) => state.bills.filter((b: any) => b.periodStart === monthStart(month)),
  }), [state]);

  return (
    <Ctx.Provider value={{ state, dispatch, derived, hydrated: ready }}>
      <View style={{ flex: 1 }}>
        {children}
        {state.flash ? (
          <Pressable
            accessibilityRole="alert"
            accessibilityLabel={state.flash}
            onPress={() => dispatch({ type: 'clearFlash' })}
            style={{ position: 'absolute', left: 16, right: 16, bottom: 96, borderRadius: 12, borderWidth: 1, paddingHorizontal: 16, paddingVertical: 14, backgroundColor: c.surfaceHigh, borderColor: c.outlineVariant, elevation: 6, shadowColor: '#000', shadowOpacity: 0.25, shadowRadius: 8, shadowOffset: { width: 0, height: 3 } }}
          >
            <Text style={{ color: c.onBackground, fontSize: 14, fontWeight: '600' }}>{state.flash}</Text>
          </Pressable>
        ) : null}
      </View>
    </Ctx.Provider>
  );
}
export function useAppStore() { const v = useContext(Ctx); if (!v) throw new Error('AppStoreProvider missing'); return v; }
