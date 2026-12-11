import React, { useMemo, useState } from 'react';
import { View, Text, ScrollView, Pressable, StyleSheet, TextInput, useColorScheme } from 'react-native';
import { useLocalSearchParams, Link } from 'expo-router';
import { colors } from '../../src/theme/tokens';
import { StatusChip } from '../../src/components/StatusChip';
import { useAppStore } from '../../src/store/AppStore';
import { money, litres, todayIso, monthKey } from '../../src/lib/format';
import { rateFor } from '../../src/domain/billing';
import { displayName, monthLabel, translate } from '../../src/i18n';

export default function CustomerDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const scheme = useColorScheme();
  const c = colors(scheme === 'dark' ? 'dark' : 'light');
  const { state, dispatch, derived } = useAppStore();
  const lang = state.vendor.language;
  const tr = (key: string, vars?: Record<string, string | number>) => translate(lang, key, vars);
  const [amount, setAmount] = useState('');
  const [note, setNote] = useState('');
  const [rate, setRate] = useState('');
  const [pauseStart, setPauseStart] = useState(todayIso());
  const [pauseEnd, setPauseEnd] = useState(todayIso());
  const [pauseNote, setPauseNote] = useState('');
  const [calMonth, setCalMonth] = useState(monthKey(todayIso()));
  const [editName, setEditName] = useState('');
  const [editNameHi, setEditNameHi] = useState('');
  const [editNameGu, setEditNameGu] = useState('');
  const [editMobile, setEditMobile] = useState('');
  const [editAddress, setEditAddress] = useState('');
  const [editQty, setEditQty] = useState('');
  const [editing, setEditing] = useState(false);

  const cust = state.customers.find((x: any) => x.id === id);
  const outstanding = id ? derived.outstanding(id) : 0;
  const currentRate = id ? rateFor(state.rateCards, id, todayIso()) : 0;
  const month = monthKey(todayIso());
  const monthName = monthLabel(month, lang).split(' ')[0];
  const pauses = useMemo(() => state.pauses.filter((p: any) => (p.customerIds || []).includes(id) && !p.cancelledAt), [state.pauses, id]);

  const calDays = useMemo(() => {
    if (!cust) return [];
    const [y, m] = calMonth.split('-').map(Number);
    const last = new Date(y, m, 0).getDate();
    const days: any[] = [];
    for (let d = 1; d <= last; d++) {
      const iso = `${calMonth}-${String(d).padStart(2, '0')}`;
      const st = derived.resolve(cust, iso);
      days.push({ date: iso, day: d, status: st.status, qty: st.qty });
    }
    return days;
  }, [cust, calMonth, derived, state.deliveryEntries, state.pauses]);

  const bills = useMemo(() => state.bills.filter((b: any) => b.customerId === id).sort((a: any, b: any) => b.periodStart.localeCompare(a.periodStart)), [state.bills, id]);

  if (!cust) {
    return <View style={{ flex: 1, backgroundColor: c.background, padding: 16 }}><Text style={{ color: c.onBackground }}>{tr('cd.notFound')}</Text></View>;
  }

  const recordPayment = () => {
    const n = Number(amount);
    if (!n || n <= 0) return;
    dispatch({ type: 'addPayment', payload: { customerId: cust.id, amount: n, mode: 'cash', paidOn: todayIso(), reference: note.trim() } });
    setAmount(''); setNote('');
  };
  const saveRate = () => { const n = Number(rate); if (!n || n <= 0) return; dispatch({ type: 'addRate', customerId: cust.id, rate: n, effectiveFrom: todayIso() }); setRate(''); };
  const addPause = () => { if (!pauseStart || !pauseEnd) return; dispatch({ type: 'addPause', payload: { customerIds: [cust.id], startDate: pauseStart, endDate: pauseEnd, note: pauseNote } }); setPauseNote(''); };
  const generateBill = () => dispatch({ type: 'generateBills', month, today: todayIso() });
  const shiftCal = (delta: number) => { const [y,m]=calMonth.split('-').map(Number); const d=new Date(y,m-1+delta,1); setCalMonth(`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}`); };
  const startEdit = () => { setEditName(cust.name||''); setEditNameHi(cust.nameHi||''); setEditNameGu(cust.nameGu||''); setEditMobile(cust.mobile||''); setEditAddress(cust.address||''); setEditQty(String(cust.defaultQty||1)); setEditing(true); };
  const saveEdit = () => { dispatch({ type:'updateCustomer', id: cust.id, patch: { name: editName.trim()||cust.name, nameHi: editNameHi.trim(), nameGu: editNameGu.trim(), mobile: editMobile.trim(), address: editAddress.trim(), defaultQty: Number(editQty)||cust.defaultQty } }); setEditing(false); };
  const tapDay = (d: any) => {
    // cycle: delivered -> skipped -> delivered (with scheduled qty). For planned/paused, mark delivered.
    const next = d.status === 'delivered' ? 'skipped' : 'delivered';
    const qty = next === 'delivered' ? (d.qty || cust.defaultQty) : 0;
    dispatch({ type: 'mark', customerId: cust.id, date: d.date, status: next as any, qty });
  };

  const statusColor = (s: string) => ({ delivered: c.delivered, skipped: c.skipped, paused: c.paused, planned: c.outline, pending: c.skipped } as any)[s] || c.outline;

  return (
    <ScrollView style={{ flex: 1, backgroundColor: c.background }} contentContainerStyle={{ padding: 16, gap: 12, paddingBottom: 32 }}>
      <View style={[styles.card, { backgroundColor: c.surfaceLowest, borderColor: c.outlineVariant }]}>
        <View style={{ flexDirection:'row', justifyContent:'space-between', gap: 8 }}>
          <View style={{ flex: 1 }}>
            <Text style={{ color: c.onBackground, fontSize: 24, fontWeight: '700' }}>{displayName(cust, lang)}</Text>
            <Text style={{ color: c.outline, marginTop: 4 }}>{cust.mobile || tr('cd.noMobile')} · {cust.address || tr('cd.noAddress')}</Text>
          </View>
          <StatusChip status={cust.isArchived ? 'paused' : 'delivered'} label={cust.isArchived ? tr('cd.archived') : tr('cd.active')} />
        </View>
        <View style={[styles.metrics, { backgroundColor: c.surfaceLow }]}>
          <Metric label={tr('cd.default')} value={litres(cust.defaultQty)} c={c} />
          <Metric label={tr('cd.rate')} value={currentRate ? `${money(currentRate)}/L` : '-'} c={c} />
          <Metric label={tr('cd.outstanding')} value={money(outstanding)} c={c} danger={outstanding > 0} />
        </View>
        <View style={{ flexDirection:'row', gap: 8, marginTop: 12, flexWrap:'wrap' }}>
          <Pressable onPress={generateBill} style={[styles.primaryBtn, { backgroundColor: c.primaryContainer, flex: 1 }]}><Text style={{ color: c.onPrimaryContainer, fontWeight: '700' }}>{tr('cd.generateBill', { month: monthName })}</Text></Pressable>
          <Pressable onPress={startEdit} style={[styles.primaryBtn, { backgroundColor: c.secondaryContainer }]}><Text style={{ color: c.onSecondaryContainer, fontWeight: '700' }}>{editing ? tr('cd.editing') : tr('cd.edit')}</Text></Pressable>
          <Pressable onPress={() => dispatch({ type: 'archiveCustomer', id: cust.id, archived: !cust.isArchived })} style={[styles.primaryBtn, { backgroundColor: c.surfaceContainer }]}><Text style={{ color: c.onBackground, fontWeight: '700' }}>{cust.isArchived ? tr('cd.unarchive') : tr('cd.archive')}</Text></Pressable>
        </View>
        {editing && (
          <View style={{ marginTop: 12, gap: 8 }}>
            <TextInput value={editName} onChangeText={setEditName} placeholder={tr('cd.nameEn')} placeholderTextColor={c.outline} style={[styles.input,{borderColor:c.outlineVariant,color:c.onBackground,backgroundColor:c.surface}]} />
            <TextInput value={editNameHi} onChangeText={setEditNameHi} placeholder={tr('cd.nameHi')} placeholderTextColor={c.outline} style={[styles.input,{borderColor:c.outlineVariant,color:c.onBackground,backgroundColor:c.surface}]} />
            <TextInput value={editNameGu} onChangeText={setEditNameGu} placeholder={tr('cd.nameGu')} placeholderTextColor={c.outline} style={[styles.input,{borderColor:c.outlineVariant,color:c.onBackground,backgroundColor:c.surface}]} />
            <TextInput value={editMobile} onChangeText={setEditMobile} placeholder={tr('cd.mobile')} placeholderTextColor={c.outline} keyboardType="phone-pad" style={[styles.input,{borderColor:c.outlineVariant,color:c.onBackground,backgroundColor:c.surface}]} />
            <TextInput value={editAddress} onChangeText={setEditAddress} placeholder={tr('cd.address')} placeholderTextColor={c.outline} style={[styles.input,{borderColor:c.outlineVariant,color:c.onBackground,backgroundColor:c.surface}]} />
            <TextInput value={editQty} onChangeText={setEditQty} placeholder={tr('cd.qty')} placeholderTextColor={c.outline} keyboardType="decimal-pad" style={[styles.input,{borderColor:c.outlineVariant,color:c.onBackground,backgroundColor:c.surface}]} />
            <View style={{ flexDirection:'row', gap: 8 }}>
              <Pressable onPress={saveEdit} style={[styles.primaryBtn,{backgroundColor:c.primaryContainer, flex:1}]}><Text style={{color:c.onPrimaryContainer,fontWeight:'700'}}>{tr('cd.save')}</Text></Pressable>
              <Pressable onPress={() => setEditing(false)} style={[styles.primaryBtn,{backgroundColor:c.surfaceContainer, flex:1}]}><Text style={{color:c.onBackground,fontWeight:'700'}}>{tr('cd.cancel')}</Text></Pressable>
            </View>
          </View>
        )}
      </View>

      <View style={[styles.card, { backgroundColor: c.surfaceLowest, borderColor: c.outlineVariant, gap: 10 }]}>
        <Text style={{ color: c.onBackground, fontWeight: '700', fontSize: 16 }}>{tr('cd.ratePause')}</Text>
        <View style={{ flexDirection:'row', gap: 8 }}>
          <TextInput value={rate} onChangeText={setRate} placeholder={tr('cd.newRate', { rate: currentRate || '-' })} placeholderTextColor={c.outline} keyboardType="decimal-pad" style={[styles.input, { borderColor: c.outlineVariant, color: c.onBackground, backgroundColor: c.surface, flex: 1 }]} />
          <Pressable onPress={saveRate} style={[styles.smallBtn, { backgroundColor: c.secondaryContainer }]}><Text style={{ color: c.onSecondaryContainer, fontWeight: '700' }}>{tr('cd.saveRate')}</Text></Pressable>
        </View>
        <Text style={{ color: c.outline, fontSize: 12 }}>{tr('cd.pauseHint')}</Text>
        <View style={{ flexDirection:'row', gap: 8 }}>
          <TextInput value={pauseStart} onChangeText={setPauseStart} placeholder={tr('cd.start')} placeholderTextColor={c.outline} style={[styles.input, { borderColor: c.outlineVariant, color: c.onBackground, backgroundColor: c.surface, flex: 1 }]} />
          <TextInput value={pauseEnd} onChangeText={setPauseEnd} placeholder={tr('cd.end')} placeholderTextColor={c.outline} style={[styles.input, { borderColor: c.outlineVariant, color: c.onBackground, backgroundColor: c.surface, flex: 1 }]} />
        </View>
        <TextInput value={pauseNote} onChangeText={setPauseNote} placeholder={tr('cd.pauseNote')} placeholderTextColor={c.outline} style={[styles.input, { borderColor: c.outlineVariant, color: c.onBackground, backgroundColor: c.surface }]} />
        <Pressable onPress={addPause} style={[styles.primaryBtn, { backgroundColor: c.pausedContainer }]}><Text style={{ color: c.paused, fontWeight: '700' }}>{tr('cd.addPause')}</Text></Pressable>
        {pauses.map((p: any) => (
          <View key={p.id} style={[styles.pauseRow, { borderColor: c.outlineVariant }]}>
            <Text style={{ color: c.onBackground, flex: 1 }}>{p.startDate} to {p.endDate}{p.note ? ` · ${p.note}` : ''}</Text>
            <Pressable onPress={() => dispatch({ type: 'cancelPause', pauseId: p.id })}><Text style={{ color: c.error, fontWeight: '700' }}>{tr('cd.cancel')}</Text></Pressable>
          </View>
        ))}
      </View>

      <View style={[styles.card, { backgroundColor: c.surfaceLowest, borderColor: c.outlineVariant, gap: 10 }]}>
        <View style={{ flexDirection:'row', justifyContent:'space-between', alignItems:'center' }}>
          <Pressable accessibilityLabel={tr('a11y.prevMonth')} onPress={() => shiftCal(-1)} style={[styles.navBtn,{backgroundColor:c.surfaceContainer}]}><Text style={{color:c.onBackground,fontWeight:'700'}}>‹</Text></Pressable>
          <Text style={{ color: c.onBackground, fontWeight: '700', fontSize: 16 }}>{monthLabel(calMonth, lang)}</Text>
          <Pressable accessibilityLabel={tr('a11y.nextMonth')} onPress={() => shiftCal(1)} style={[styles.navBtn,{backgroundColor:c.surfaceContainer}]}><Text style={{color:c.onBackground,fontWeight:'700'}}>›</Text></Pressable>
        </View>
        <View style={styles.calGrid}>
          {calDays.map((d: any) => (
            <Pressable key={d.date} onPress={() => tapDay(d)} style={[styles.calCell, { backgroundColor: c.surfaceLow, borderColor: c.outlineVariant }]}> 
              <Text style={{ color: c.onBackground, fontWeight: '700', fontSize: 12 }}>{d.day}</Text>
              <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: statusColor(d.status), marginTop: 4 }} />
              <Text style={{ color: c.outline, fontSize: 9, marginTop: 2 }}>{d.qty ? litres(d.qty).replace(' L','') : ''}</Text>
            </Pressable>
          ))}
        </View>
        <Text style={{ color: c.outline, fontSize: 11 }}>{tr('cd.calendarHint')}</Text>
      </View>

      <View style={[styles.card, { backgroundColor: c.surfaceLowest, borderColor: c.outlineVariant, gap: 10 }]}>
        <Text style={{ color: c.onBackground, fontWeight: '700', fontSize: 16 }}>{tr('cd.recordPayment')}</Text>
        <TextInput value={amount} onChangeText={setAmount} placeholder={tr('cd.amount')} placeholderTextColor={c.outline} keyboardType="decimal-pad" style={[styles.input, { borderColor: c.outlineVariant, color: c.onBackground, backgroundColor: c.surface }]} />
        <TextInput value={note} onChangeText={setNote} placeholder={tr('cd.reference')} placeholderTextColor={c.outline} style={[styles.input, { borderColor: c.outlineVariant, color: c.onBackground, backgroundColor: c.surface }]} />
        <Pressable onPress={recordPayment} style={[styles.primaryBtn, { backgroundColor: c.secondaryContainer }]}><Text style={{ color: c.onSecondaryContainer, fontWeight: '700' }}>{tr('cd.savePayment')}</Text></Pressable>
      </View>

      <View style={[styles.card, { backgroundColor: c.surfaceLowest, borderColor: c.outlineVariant, gap: 8 }]}>
        <Text style={{ color: c.onBackground, fontWeight: '700', fontSize: 16 }}>{tr('cd.bills')}</Text>
        {bills.length === 0 && <Text style={{ color: c.outline }}>{tr('cd.noBills')}</Text>}
        {bills.map((b: any) => (
          <Link key={b.id} href={`/bill/${b.id}`} asChild>
            <Pressable style={[styles.billRow, { borderColor: c.outlineVariant }]}>
              <View style={{ flex: 1 }}>
                <Text style={{ color: c.onBackground, fontWeight: '600' }}>{monthLabel(monthKey(b.periodStart), lang)}</Text>
                <Text style={{ color: c.outline, fontSize: 12 }}>{litres(b.totalQty)} · {money(b.amountDue)}</Text>
              </View>
              <StatusChip status={b.status} />
              <Text style={{ color: b.amountPayable > 0 ? c.error : c.delivered, fontWeight: '700', marginLeft: 8 }}>{money(b.amountPayable)}</Text>
            </Pressable>
          </Link>
        ))}
      </View>
    </ScrollView>
  );
}

function Metric({ label, value, c, danger }: any) {
  return <View style={{ flex: 1, gap: 2 }}><Text style={{ fontSize: 10, color: c.outline, fontWeight: '700' }}>{String(label).toUpperCase()}</Text><Text style={{ fontSize: 13, fontWeight: '700', color: danger ? c.error : c.onBackground }}>{value}</Text></View>;
}

const styles = StyleSheet.create({
  card: { padding: 16, borderRadius: 18, borderWidth: 1 },
  metrics: { flexDirection: 'row', gap: 8, marginTop: 14, padding: 12, borderRadius: 14 },
  input: { minHeight: 48, borderWidth: 1, borderRadius: 12, paddingHorizontal: 12 },
  primaryBtn: { minHeight: 48, borderRadius: 999, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 16 },
  smallBtn: { minHeight: 48, borderRadius: 12, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 14 },
  billRow: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 10, borderTopWidth: 1 },
  pauseRow: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 8, borderTopWidth: 1 },
  calGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  calCell: { width: '13%', minWidth: 42, paddingVertical: 8, borderRadius: 10, borderWidth: 1, alignItems: 'center' },
  navBtn: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
});
