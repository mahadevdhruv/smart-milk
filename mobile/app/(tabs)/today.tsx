import React, { useMemo, useState } from 'react';
import { View, Text, ScrollView, Pressable, StyleSheet, useColorScheme } from 'react-native';
import { colors } from '../../src/theme/tokens';
import { StatusChip } from '../../src/components/StatusChip';
import { todayIso, litres } from '../../src/lib/format';
import { useAppStore } from '../../src/store/AppStore';
import { displayName, translate } from '../../src/i18n';

function shiftIso(date: string, delta: number) {
  const [y,m,d] = date.split('-').map(Number);
  const dt = new Date(y, m-1, d + delta);
  return `${dt.getFullYear()}-${String(dt.getMonth()+1).padStart(2,'0')}-${String(dt.getDate()).padStart(2,'0')}`;
}

export default function TodayScreen() {
  const scheme = useColorScheme();
  const c = colors(scheme === 'dark' ? 'dark' : 'light');
  const { state, dispatch, derived } = useAppStore();
  const lang = state.vendor.language;
  const tr = (key: string, vars?: Record<string, string | number>) => translate(lang, key, vars);
  const [date, setDate] = useState(todayIso());
  const [qtyDraft, setQtyDraft] = useState<Record<string, number>>({});

  const rows = useMemo(() => derived.activeCustomers.map((cust: any) => {
    const st = derived.resolve(cust, date);
    const draftQty = qtyDraft[cust.id] ?? (st.status === 'delivered' ? st.qty : (st.qty || cust.defaultQty));
    return { cust, st, draftQty };
  }), [derived, date, qtyDraft, state.deliveryEntries, state.pauses]);

  const delivered = rows.filter((r: any) => r.st.status === 'delivered').length;
  const skipped = rows.filter((r: any) => r.st.status === 'skipped').length;
  const litresTotal = rows.filter((r: any) => r.st.status === 'delivered').reduce((s: number, r: any) => s + (r.st.qty || 0), 0);

  const setQty = (id: string, base: number, delta: number) => {
    setQtyDraft(prev => ({ ...prev, [id]: Math.max(0.25, Math.round(((prev[id] ?? base) + delta) * 4) / 4) }));
  };
  const mark = (cust: any, status: 'delivered' | 'skipped') => {
    const qty = status === 'delivered' ? (qtyDraft[cust.id] ?? derived.scheduledQty(cust, date)) : 0;
    dispatch({ type: 'mark', customerId: cust.id, date, status, qty });
  };
  const addExtra = (cust: any) => {
    dispatch({ type: 'addExtra', customerId: cust.id, date, qty: 0.5, note: 'Extra' });
  };

  return (
    <ScrollView style={{ flex: 1, backgroundColor: c.background }} contentContainerStyle={{ padding: 16, gap: 12, paddingBottom: 32 }}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
        <Pressable accessibilityLabel={tr('a11y.prevDay')} onPress={() => setDate(d => shiftIso(d, -1))} style={[styles.navBtn, { backgroundColor: c.surfaceContainer }]}><Text style={{ color: c.onBackground, fontWeight: '700' }}>‹</Text></Pressable>
        <View style={{ alignItems:'center' }}>
          <Text style={{ color: c.onBackground, fontSize: 16, fontWeight: '700' }}>{date}</Text>
          <Text style={{ color: c.outline, fontSize: 12 }}>{date === todayIso() ? tr('today.today') : tr('today.tapArrows')}</Text>
        </View>
        <Pressable accessibilityLabel={tr('a11y.nextDay')} onPress={() => setDate(d => shiftIso(d, 1))} style={[styles.navBtn, { backgroundColor: c.surfaceContainer }]}><Text style={{ color: c.onBackground, fontWeight: '700' }}>›</Text></Pressable>
      </View>
      <Text style={{ color: c.outline, fontSize: 13 }}>{tr('today.oneTap')}</Text>
      <View style={styles.summaryRow}>
        <Summary label={tr('today.delivered')} value={String(delivered)} tint={c.delivered} bg={c.surfaceLowest} c={c} />
        <Summary label={tr('today.skipped')} value={String(skipped)} tint={c.skipped} bg={c.surfaceLowest} c={c} />
        <Summary label={tr('today.litres')} value={litres(litresTotal)} tint={c.primary} bg={c.surfaceLowest} c={c} />
      </View>
      {rows.map(({ cust, st, draftQty }: any) => (
        <View key={cust.id} style={[styles.card, { backgroundColor: c.surfaceLowest, borderColor: c.outlineVariant }]}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
            <Text numberOfLines={2} style={{ color: c.onBackground, fontSize: 16, fontWeight: '700', flex: 1 }}>{displayName(cust, lang)}</Text>
            <StatusChip status={(st.status as any) || 'pending'} />
          </View>
          <Text style={{ color: c.outline, fontSize: 12 }}>{tr('today.default')} {litres(cust.defaultQty)} · {tr('today.todayQty')} {litres(st.qty || cust.defaultQty)}</Text>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 2 }}>
            <RoundBtn label="-" onPress={() => setQty(cust.id, draftQty, -0.25)} bg={c.surfaceContainer} fg={c.onBackground} />
            <Text style={{ color: c.onBackground, fontWeight: '700', minWidth: 52, textAlign: 'center' }}>{litres(draftQty)}</Text>
            <RoundBtn label="+" onPress={() => setQty(cust.id, draftQty, 0.25)} bg={c.surfaceContainer} fg={c.onBackground} />
            <Pressable onPress={() => addExtra(cust)} style={{ marginLeft: 'auto', minHeight: 48, paddingHorizontal: 8, justifyContent: 'center', flexShrink: 1 }}>
              <Text numberOfLines={1} style={{ color: c.extra, fontWeight: '700' }}>{tr('today.extra')}</Text>
            </Pressable>
          </View>
          <View style={{ flexDirection: 'row', gap: 8, marginTop: 2 }}>
            <Btn label={tr('today.delivered')} onPress={() => mark(cust, 'delivered')} bg={c.deliveredContainer} fg={c.delivered} style={{ flex: 1 }} />
            <Btn label={tr('today.skip')} onPress={() => mark(cust, 'skipped')} bg={c.skippedContainer} fg={c.skipped} style={{ flex: 1 }} />
          </View>
        </View>
      ))}
      <Text style={{ color: c.outline, fontSize: 12, marginTop: 4 }}>{tr('today.outbox', { n: state.outbox.length })}</Text>
    </ScrollView>
  );
}

function Summary({ label, value, tint, bg, c }: { label: string; value: string; tint: string; bg: string; c: any }) {
  return <View style={{ flex: 1, padding: 14, borderRadius: 16, backgroundColor: bg, gap: 4 }}><Text style={{ color: c.outline, fontSize: 12 }}>{label}</Text><Text style={{ color: tint, fontSize: 22, fontWeight: '700' }}>{value}</Text></View>;
}
function Btn({ label, onPress, bg, fg, style }: any) {
  return <Pressable onPress={onPress} style={({pressed}) => [{ minHeight: 48, paddingHorizontal: 12, borderRadius: 999, backgroundColor: bg, alignItems:'center', justifyContent:'center', opacity: pressed?0.85:1 }, style]}><Text numberOfLines={1} style={{ color: fg, fontWeight:'700', fontSize: 14 }}>{label}</Text></Pressable>;
}
function RoundBtn({ label, onPress, bg, fg }: any) {
  return <Pressable onPress={onPress} style={({pressed}) => [{ width: 44, height: 44, borderRadius: 22, backgroundColor: bg, alignItems:'center', justifyContent:'center', opacity: pressed?0.85:1 }]}><Text style={{ color: fg, fontWeight:'800', fontSize: 18 }}>{label}</Text></Pressable>;
}
const styles = StyleSheet.create({
  summaryRow: { flexDirection: 'row', gap: 10 },
  card: { padding: 14, borderRadius: 18, borderWidth: 1, gap: 8 },
  navBtn: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
});
