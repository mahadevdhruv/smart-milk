import React, { useMemo, useState } from 'react';
import { View, Text, ScrollView, Pressable, StyleSheet, TextInput, useColorScheme } from 'react-native';
import { Link } from 'expo-router';
import { colors } from '../../src/theme/tokens';
import { money, litres, todayIso } from '../../src/lib/format';
import { useAppStore } from '../../src/store/AppStore';
import { rateFor } from '../../src/domain/billing';
import { displayName, translate } from '../../src/i18n';

export default function CustomersScreen() {
  const scheme = useColorScheme();
  const c = colors(scheme === 'dark' ? 'dark' : 'light');
  const { state, dispatch, derived } = useAppStore();
  const lang = state.vendor.language;
  const tr = (key: string, vars?: Record<string, string | number>) => translate(lang, key, vars);
  const [open, setOpen] = useState(false);
  const [name, setName] = useState('');
  const [nameHi, setNameHi] = useState('');
  const [nameGu, setNameGu] = useState('');
  const [mobile, setMobile] = useState('');
  const [qty, setQty] = useState('1');
  const [rate, setRate] = useState('60');

  const rows = useMemo(() => derived.activeCustomers.map((cust: any) => {
    const outstanding = derived.outstanding(cust.id);
    const rate = rateFor(state.rateCards, cust.id, todayIso());
    return { cust, outstanding, rate };
  }), [derived, state.rateCards, state.bills, state.payments, state.adjustments]);

  const add = () => {
    if (!name.trim()) return;
    dispatch({ type: 'addCustomer', payload: { name: name.trim(), nameHi: nameHi.trim(), nameGu: nameGu.trim(), mobile: mobile.trim(), defaultQty: Number(qty) || 1, rate: Number(rate) || 0, effectiveFrom: todayIso() } });
    setName(''); setNameHi(''); setNameGu(''); setMobile(''); setQty('1'); setRate('60'); setOpen(false);
  };

  return (
    <ScrollView style={{ flex: 1, backgroundColor: c.background }} contentContainerStyle={{ padding: 16, gap: 12, paddingBottom: 32 }}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
        <Text style={{ color: c.outline, fontSize: 13, flex: 1 }}>{tr('cust.subtitle')}</Text>
        <Pressable onPress={() => setOpen(v => !v)} style={[styles.addBtn, { backgroundColor: c.primaryContainer }]}><Text style={{ color: c.onPrimaryContainer, fontWeight: '700' }}>{open ? tr('cust.close') : tr('cust.add')}</Text></Pressable>
      </View>

      {open && (
        <View style={[styles.form, { backgroundColor: c.surfaceLowest, borderColor: c.outlineVariant }]}> 
          <Text style={{ color: c.onBackground, fontWeight: '700', fontSize: 16 }}>{tr('cust.new')}</Text>
          <Field label={tr('cust.name')} value={name} onChangeText={setName} placeholder={tr('cust.namePlaceholder')} c={c} />
          <View style={{ flexDirection: 'row', gap: 10 }}>
            <View style={{ flex: 1 }}><Field label={tr('cust.nameHi')} value={nameHi} onChangeText={setNameHi} placeholder={'सुरेश'} c={c} /></View>
            <View style={{ flex: 1 }}><Field label={tr('cust.nameGu')} value={nameGu} onChangeText={setNameGu} placeholder={'સુરેશ'} c={c} /></View>
          </View>
          <NamePreview name={name} nameHi={nameHi} nameGu={nameGu} label={tr('cust.namePreview')} c={c} />
          <Field label={tr('cust.mobile')} value={mobile} onChangeText={setMobile} placeholder={tr('cust.mobilePlaceholder')} c={c} keyboardType="phone-pad" />
          <View style={{ flexDirection: 'row', gap: 10 }}>
            <View style={{ flex: 1 }}><Field label={tr('cust.defaultQty')} value={qty} onChangeText={setQty} placeholder="1" c={c} keyboardType="decimal-pad" /></View>
            <View style={{ flex: 1 }}><Field label={tr('cust.rate')} value={rate} onChangeText={setRate} placeholder="60" c={c} keyboardType="decimal-pad" /></View>
          </View>
          <Pressable onPress={add} style={[styles.saveBtn, { backgroundColor: c.primaryContainer }]}><Text style={{ color: c.onPrimaryContainer, fontWeight: '700' }}>{tr('cust.save')}</Text></Pressable>
        </View>
      )}

      {rows.map(({ cust, outstanding, rate }: any) => (
        <Link key={cust.id} href={`/customer/${cust.id}`} asChild>
          <Pressable style={[styles.card, { backgroundColor: c.surfaceLowest, borderColor: c.outlineVariant }]}>
            <Text style={{ color: c.onBackground, fontSize: 17, fontWeight: '700' }}>{displayName(cust, lang)}</Text>
            <Text style={{ color: c.outline, marginTop: 2 }}>{cust.mobile || tr('cust.noMobile')}</Text>
            <View style={[styles.metrics, { backgroundColor: c.surfaceLow }]}>
              <Metric label={tr('cust.default')} value={litres(cust.defaultQty)} c={c} />
              <Metric label={tr('cd.rate')} value={rate ? `${money(rate)}/L` : '-'} c={c} />
              <Metric label={tr('cust.outstanding')} value={money(outstanding)} c={c} danger={outstanding > 0} />
            </View>
          </Pressable>
        </Link>
      ))}
      {rows.length === 0 && <Text style={{ color: c.outline }}>{tr('cust.empty')}</Text>}
    </ScrollView>
  );
}

function Field({ label, value, onChangeText, placeholder, c, keyboardType }: any) {
  return (
    <View style={{ gap: 6 }}>
      <Text style={{ color: c.outline, fontSize: 12, fontWeight: '600' }}>{label}</Text>
      <TextInput value={value} onChangeText={onChangeText} placeholder={placeholder} placeholderTextColor={c.outline}
        keyboardType={keyboardType} style={{ minHeight: 48, borderWidth: 1, borderColor: c.outlineVariant, borderRadius: 12, paddingHorizontal: 12, color: c.onBackground, backgroundColor: c.surface }} />
    </View>
  );
}

function NamePreview({ name, nameHi, nameGu, label, c }: any) {
  const chips = [
    { key: 'en', langLabel: 'EN', value: name },
    { key: 'hi', langLabel: '\u0939\u093f\u0902\u0926\u0940', value: nameHi || name, fallback: !nameHi && !!name },
    { key: 'gu', langLabel: '\u0a97\u0ac1\u0a9c\u0ab0\u0abe\u0aa4\u0ac0', value: nameGu || name, fallback: !nameGu && !!name },
  ];
  return (
    <View style={{ gap: 8, padding: 10, borderRadius: 12, backgroundColor: c.surfaceContainer, borderWidth: 1, borderColor: c.outlineVariant }}>
      <Text style={{ color: c.outline, fontSize: 11, fontWeight: '700', letterSpacing: 0.4 }}>{String(label).toUpperCase()}</Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
        {chips.map(chip => (
          <View key={chip.key} style={{ flexDirection: 'row', alignItems: 'baseline', gap: 6, paddingVertical: 6, paddingHorizontal: 10, borderRadius: 999, backgroundColor: c.surfaceLowest, borderWidth: 1, borderStyle: chip.fallback ? 'dashed' : 'solid', borderColor: c.outlineVariant, opacity: chip.fallback ? 0.6 : 1 }}>
            <Text style={{ color: c.primary, fontSize: 10, fontWeight: '700' }}>{chip.langLabel}</Text>
            <Text style={{ color: c.onBackground, fontSize: 13, fontWeight: '600' }}>{chip.value || '\u2014'}</Text>
          </View>
        ))}
      </View>
    </View>
  );
}

function Metric({ label, value, c, danger }: any) {
  return <View style={{ flex:1, gap:2 }}><Text style={{ fontSize:10, color:c.outline, fontWeight:'700' }}>{String(label).toUpperCase()}</Text><Text style={{ fontSize:13, fontWeight:'700', color: danger?c.error:c.onBackground }}>{value}</Text></View>;
}
const styles = StyleSheet.create({
  card: { padding: 16, borderRadius: 18, borderWidth: 1 },
  metrics: { flexDirection:'row', gap: 8, marginTop: 14, padding: 12, borderRadius: 14 },
  addBtn: { minHeight: 44, paddingHorizontal: 14, borderRadius: 999, alignItems:'center', justifyContent:'center' },
  form: { padding: 16, borderRadius: 18, borderWidth: 1, gap: 12 },
  saveBtn: { minHeight: 48, borderRadius: 999, alignItems:'center', justifyContent:'center', marginTop: 4 },
});
