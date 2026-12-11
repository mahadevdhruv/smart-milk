import React, { useMemo, useState } from 'react';
import { View, Text, ScrollView, Pressable, StyleSheet, useColorScheme } from 'react-native';
import { Link } from 'expo-router';
import { colors } from '../../src/theme/tokens';
import { StatusChip } from '../../src/components/StatusChip';
import { money, litres, todayIso, monthKey } from '../../src/lib/format';
import { useAppStore } from '../../src/store/AppStore';
import { displayName, monthLabel, translate } from '../../src/i18n';

export default function BillingScreen() {
  const scheme = useColorScheme();
  const c = colors(scheme === 'dark' ? 'dark' : 'light');
  const { state, dispatch, derived } = useAppStore();
  const lang = state.vendor.language;
  const tr = (key: string, vars?: Record<string, string | number>) => translate(lang, key, vars);
  const [month, setMonth] = useState(monthKey(todayIso()));

  const bills = useMemo(() => {
    const list = derived.billsForMonth(month);
    return list
      .map((b: any) => {
        const customer = state.customers.find((x: any) => x.id === b.customerId);
        return { ...b, customerName: displayName(customer, lang) || tr('screen.customer') };
      })
      .sort((a: any, b: any) => a.customerName.localeCompare(b.customerName));
  }, [derived, month, state.customers, state.bills, lang]);

  const shiftMonth = (delta: number) => {
    const [y, m] = month.split('-').map(Number);
    const d = new Date(y, m - 1 + delta, 1);
    setMonth(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`);
  };

  const generate = () => dispatch({ type: 'generateBills', month, today: todayIso() });
  const totals = bills.reduce(
    (acc: any, b: any) => ({ qty: acc.qty + (b.totalQty || 0), due: acc.due + (b.amountDue || 0), payable: acc.payable + (b.amountPayable || 0) }),
    { qty: 0, due: 0, payable: 0 }
  );

  return (
    <ScrollView style={{ flex: 1, backgroundColor: c.background }} contentContainerStyle={{ padding: 16, gap: 12, paddingBottom: 32 }}>
      <Text style={{ color: c.outline, fontSize: 13 }}>{tr('bill.subtitle')}</Text>

      <View style={[styles.card, { backgroundColor: c.surfaceLowest, borderColor: c.outlineVariant }]}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
          <Pressable accessibilityLabel={tr('a11y.prevMonth')} onPress={() => shiftMonth(-1)} style={[styles.navBtn, { backgroundColor: c.surfaceContainer }]}>
            <Text style={{ color: c.onBackground, fontWeight: '700', fontSize: 18 }}>‹</Text>
          </Pressable>
          <View style={{ alignItems: 'center', flex: 1 }}>
            <Text style={{ color: c.onBackground, fontSize: 18, fontWeight: '700', textAlign: 'center' }}>{monthLabel(month, lang)}</Text>
            <Text style={{ color: c.outline, fontSize: 12 }}>{tr('bill.count', { n: bills.length })}</Text>
          </View>
          <Pressable accessibilityLabel={tr('a11y.nextMonth')} onPress={() => shiftMonth(1)} style={[styles.navBtn, { backgroundColor: c.surfaceContainer }]}>
            <Text style={{ color: c.onBackground, fontWeight: '700', fontSize: 18 }}>›</Text>
          </Pressable>
        </View>
        <View style={{ flexDirection: 'row', gap: 10, marginTop: 14 }}>
          <Mini label={tr('bill.totalQty')} value={litres(totals.qty)} c={c} />
          <Mini label={tr('bill.amountDue')} value={money(totals.due)} c={c} />
          <Mini label={tr('bill.payable')} value={money(totals.payable)} c={c} danger={totals.payable > 0} />
        </View>
        <Pressable onPress={generate} style={[styles.primaryBtn, { backgroundColor: c.primaryContainer, marginTop: 14 }]}>
          <Text style={{ color: c.onPrimaryContainer, fontWeight: '700' }}>{tr('bill.generate')}</Text>
        </Pressable>
      </View>

      {bills.length === 0 && (
        <View style={[styles.card, { backgroundColor: c.surfaceLowest, borderColor: c.outlineVariant }]}>
          <Text style={{ color: c.onBackground, fontWeight: '700' }}>{tr('bill.emptyTitle')}</Text>
          <Text style={{ color: c.outline, marginTop: 4 }}>{tr('bill.emptyBody')}</Text>
        </View>
      )}

      {bills.map((b: any) => (
        <Link key={b.id} href={`/bill/${b.id}`} asChild>
          <Pressable style={[styles.row, { backgroundColor: c.surfaceLowest, borderColor: c.outlineVariant }]}>
            <View style={{ flex: 1, gap: 4 }}>
              <Text style={{ color: c.onBackground, fontSize: 16, fontWeight: '700' }}>{b.customerName}</Text>
              <Text style={{ color: c.outline, fontSize: 12 }}>{monthLabel(month, lang)} · {litres(b.totalQty || 0)} · {money(b.amountDue || 0)}</Text>
              <StatusChip status={b.status} />
            </View>
            <View style={{ alignItems: 'flex-end', gap: 6 }}>
              <Text style={{ color: c.outline, fontSize: 10, fontWeight: '700' }}>{tr('bill.amountPayable')}</Text>
              <Text style={{ color: (b.amountPayable || 0) > 0 ? c.error : c.delivered, fontSize: 16, fontWeight: '700' }}>{money(b.amountPayable || 0)}</Text>
            </View>
          </Pressable>
        </Link>
      ))}
    </ScrollView>
  );
}

function Mini({ label, value, c, danger }: any) {
  return (
    <View style={{ flex: 1, gap: 2 }}>
      <Text style={{ fontSize: 10, color: c.outline, fontWeight: '700' }}>{String(label).toUpperCase()}</Text>
      <Text style={{ fontSize: 13, fontWeight: '700', color: danger ? c.error : c.onBackground }}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { padding: 16, borderRadius: 18, borderWidth: 1 },
  row: { flexDirection: 'row', padding: 16, borderRadius: 18, borderWidth: 1, gap: 10 },
  navBtn: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  primaryBtn: { minHeight: 48, borderRadius: 999, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 16 },
});
