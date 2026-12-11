import React, { useMemo, useState } from 'react';
import { View, Text, ScrollView, Pressable, StyleSheet, Linking, useColorScheme } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { colors } from '../../src/theme/tokens';
import { StatusChip } from '../../src/components/StatusChip';
import { useAppStore } from '../../src/store/AppStore';
import { money, litres, todayIso, monthKey } from '../../src/lib/format';
import { displayName, monthLabel, translate } from '../../src/i18n';
import { shareBillPdf } from '../../src/lib/billPdf';

export default function BillDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const scheme = useColorScheme();
  const c = colors(scheme === 'dark' ? 'dark' : 'light');
  const { state, dispatch } = useAppStore();
  const lang = state.vendor.language;
  const tr = (key: string, vars?: Record<string, string | number>) => translate(lang, key, vars);
  const [pdfMsg, setPdfMsg] = useState('');
  const [pdfBusy, setPdfBusy] = useState(false);

  const bill = state.bills.find((b: any) => b.id === id);
  const customer = state.customers.find((x: any) => x.id === bill?.customerId);
  const vendor = state.vendor;
  const billFormat = state.settings.billFormat ?? 'modern';

  const lines = useMemo(() => (bill?.lines || []).slice().sort((a: any, b: any) => a.date.localeCompare(b.date)), [bill]);

  if (!bill) {
    return <View style={{ flex: 1, backgroundColor: c.background, padding: 16 }}><Text style={{ color: c.onBackground }}>{tr('bd.notFound')}</Text></View>;
  }

  const month = monthKey(bill.periodStart);
  const monthText = monthLabel(month, lang);
  const customerName = displayName(customer, lang);
  const finalise = () => dispatch({ type: 'finaliseBill', billId: bill.id, today: todayIso() });

  const upiUri = vendor.upiId
    ? `upi://pay?pa=${encodeURIComponent(vendor.upiId)}&pn=${encodeURIComponent(vendor.businessName || vendor.name || 'Smart Milk')}&am=${encodeURIComponent((bill.amountPayable || 0).toFixed(2))}&cu=INR&tn=${encodeURIComponent(`Milk ${monthText}`)}`
    : '';

  const sharePdf = async () => {
    if (pdfBusy) return;
    setPdfMsg('');
    setPdfBusy(true);
    try {
      await shareBillPdf({ bill, customer, vendor, lang, format: billFormat });
    } catch (err: any) {
      setPdfMsg(err?.message === 'sharing-unavailable' ? tr('msg.pdfUnavailable') : tr('msg.pdfError'));
    } finally {
      setPdfBusy(false);
    }
  };

  return (
    <ScrollView style={{ flex: 1, backgroundColor: c.background }} contentContainerStyle={{ padding: 16, gap: 12, paddingBottom: 32 }}>
      <View style={[styles.card, { backgroundColor: c.surfaceLowest, borderColor: c.outlineVariant }]}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 12, alignItems: 'flex-start' }}>
          <View style={{ flex: 1 }}>
            <Text style={{ color: c.onBackground, fontSize: 22, fontWeight: '700' }}>{customerName || tr('screen.customer')}</Text>
            <Text style={{ color: c.outline, marginTop: 4 }}>{monthText} · {bill.periodStart} to {bill.periodEnd}</Text>
          </View>
          <StatusChip status={bill.status} />
        </View>

        <View style={[styles.metrics, { backgroundColor: c.surfaceLow }]}>
          <Metric label={tr('bd.totalQty')} value={litres(bill.totalQty)} c={c} />
          <Metric label={tr('bd.amountDue')} value={money(bill.amountDue)} c={c} />
          <Metric label={tr('bd.payable')} value={money(bill.amountPayable)} c={c} danger={bill.amountPayable > 0} />
        </View>

        <View style={{ marginTop: 14, gap: 8 }}>
          <Row label={tr('bd.prevBalance')} value={money(bill.previousBalance)} c={c} />
          <Row label={tr('bd.adjustments')} value={money(bill.adjustments)} c={c} />
          <Row label={tr('bd.payments')} value={money(bill.paymentsInPeriod)} c={c} />
          <Row label={tr('bd.rounding')} value={money(bill.roundingDiff)} c={c} />
          <Row label={tr('bd.amountPayable')} value={money(bill.amountPayable)} c={c} bold danger={bill.amountPayable > 0} />
        </View>
      </View>

      <View style={{ flexDirection: 'row', gap: 10 }}>
        {bill.status !== 'finalised' ? (
          <Pressable onPress={finalise} style={[styles.primaryBtn, { backgroundColor: c.primaryContainer, flex: 1 }]}>
            <Text style={{ color: c.onPrimaryContainer, fontWeight: '700' }}>{tr('bd.finalise')}</Text>
          </Pressable>
        ) : (
          <View style={[styles.primaryBtn, { backgroundColor: c.deliveredContainer, flex: 1 }]}>
            <Text style={{ color: c.delivered, fontWeight: '700' }}>{tr('bd.locked')}</Text>
          </View>
        )}
      </View>

      <View style={[styles.card, { backgroundColor: c.surfaceLowest, borderColor: c.outlineVariant, gap: 10 }]}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
          <Text style={{ color: c.onBackground, fontWeight: '700', fontSize: 15 }}>{tr('bd.format')}</Text>
          <Text style={{ color: c.outline, fontSize: 12, fontWeight: '600' }}>{billFormat === 'traditional' ? tr('fmt.traditional') : tr('fmt.modern')}</Text>
        </View>
        <View style={{ flexDirection: 'row', gap: 8 }}>
          {(['modern', 'traditional'] as const).map((f) => {
            const active = billFormat === f;
            return (
              <Pressable
                key={f}
                onPress={() => dispatch({ type: 'setBillFormat', format: f })}
                accessibilityRole="radio"
                accessibilityState={{ selected: active }}
                accessibilityLabel={f === 'traditional' ? tr('fmt.traditional') : tr('fmt.modern')}
                style={[styles.pill, { flex: 1, backgroundColor: active ? c.primaryContainer : c.surfaceContainer }]}
              >
                <Text style={{ color: active ? c.onPrimaryContainer : c.onBackground, fontWeight: '700', fontSize: 13 }}>
                  {f === 'traditional' ? tr('fmt.traditional') : tr('fmt.modern')}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      <Pressable
        onPress={sharePdf}
        disabled={pdfBusy}
        accessibilityRole="button"
        accessibilityLabel={tr('pdf.shareTitle')}
        accessibilityState={{ busy: pdfBusy, disabled: pdfBusy }}
        style={[styles.primaryBtn, { backgroundColor: c.primaryContainer, flexDirection: 'row', gap: 8, opacity: pdfBusy ? 0.7 : 1 }]}
      >
        <MaterialCommunityIcons name="file-pdf-box" size={22} color={c.onPrimaryContainer} />
        <Text style={{ color: c.onPrimaryContainer, fontWeight: '800' }}>{pdfBusy ? tr('pdf.preparing') : tr('bd.sharePdf')}</Text>
      </Pressable>
      {pdfMsg ? <Text style={{ color: c.error, fontSize: 12, textAlign: 'center' }}>{pdfMsg}</Text> : null}

      {upiUri ? (
        <Pressable onPress={() => Linking.openURL(upiUri).catch(() => {})} style={[styles.primaryBtn, { backgroundColor: c.surfaceContainer }]}>
          <Text style={{ color: c.onBackground, fontWeight: '700' }}>{tr('bd.openUpi')}</Text>
        </Pressable>
      ) : null}

      <View style={[styles.card, { backgroundColor: c.surfaceLowest, borderColor: c.outlineVariant, gap: 8 }]}>
        <Text style={{ color: c.onBackground, fontWeight: '700', fontSize: 16 }}>{tr('bd.lineItems')}</Text>
        {lines.length === 0 && <Text style={{ color: c.outline }}>{tr('bd.noLines')}</Text>}
        {lines.map((l: any, idx: number) => (
          <View key={`${l.date}-${l.kind}-${idx}`} style={[styles.line, { borderColor: c.outlineVariant }]}> 
            <View style={{ flex: 1 }}>
              <Text style={{ color: c.onBackground, fontWeight: '600' }}>{l.date} {l.kind === 'extra' ? `· ${tr('bd.extra')}` : ''}</Text>
              <Text style={{ color: c.outline, fontSize: 12 }}>{litres(l.qty)} x {money(l.rate)}{l.note ? ` · ${l.note}` : ''}</Text>
            </View>
            <Text style={{ color: c.onBackground, fontWeight: '700' }}>{money(l.amount)}</Text>
          </View>
        ))}
      </View>

    </ScrollView>
  );
}

function Metric({ label, value, c, danger }: any) {
  return <View style={{ flex: 1, gap: 2 }}><Text style={{ fontSize: 10, color: c.outline, fontWeight: '700' }}>{String(label).toUpperCase()}</Text><Text style={{ fontSize: 13, fontWeight: '700', color: danger ? c.error : c.onBackground }}>{value}</Text></View>;
}
function Row({ label, value, c, bold, danger }: any) {
  return <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 10 }}><Text style={{ color: c.outline, fontWeight: bold ? '700' : '400' }}>{label}</Text><Text style={{ color: danger ? c.error : c.onBackground, fontWeight: bold ? '800' : '600' }}>{value}</Text></View>;
}

const styles = StyleSheet.create({
  card: { padding: 16, borderRadius: 18, borderWidth: 1 },
  metrics: { flexDirection: 'row', gap: 8, marginTop: 14, padding: 12, borderRadius: 14 },
  primaryBtn: { minHeight: 48, borderRadius: 999, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 16 },
  pill: { minHeight: 48, borderRadius: 999, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 12 },
  line: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 10, borderTopWidth: 1 },
});
