import React, { useState } from 'react';
import { View, Text, ScrollView, Pressable, StyleSheet, TextInput, useColorScheme, Share } from 'react-native';
import { colors } from '../../src/theme/tokens';
import { useAppStore } from '../../src/store/AppStore';
import { syncWithApi, applyPulledChanges } from '../../src/sync/client';
import { LANGS, LANG_LABELS, translate } from '../../src/i18n';

export default function SettingsScreen() {
  const scheme = useColorScheme();
  const c = colors(scheme === 'dark' ? 'dark' : 'light');
  const { state, dispatch } = useAppStore();
  const v = state.vendor;
  const lang = v.language;
  const tr = (key: string, vars?: Record<string, string | number>) => translate(lang, key, vars);
  const billFormat = state.settings.billFormat ?? 'modern';
  const [apiBase, setApiBase] = useState('http://192.168.1.8:8080');
  const [syncMsg, setSyncMsg] = useState('');
  const [busy, setBusy] = useState(false);
  const [importText, setImportText] = useState('');
  const [dataMsg, setDataMsg] = useState('');

  const exportJson = async () => {
    const payload = {
      meta: { version: 1, vendorId: state.meta.vendorId, deviceId: state.meta.deviceId, timezone: state.meta.timezone, exportedAt: new Date().toISOString() },
      vendor: state.vendor, settings: state.settings,
      customers: state.customers, rateCards: state.rateCards, pauses: state.pauses, deliveryEntries: state.deliveryEntries,
      bills: state.bills, payments: state.payments, adjustments: state.adjustments,
    };
    await Share.share({ message: JSON.stringify(payload, null, 2) });
  };

  const importJson = () => {
    try {
      const p = JSON.parse(importText);
      if (!p || (p.meta?.version !== 1 && !Array.isArray(p.customers))) { setDataMsg(tr('set.invalidJson')); return; }
      dispatch({ type: 'importData', payload: p });
      setDataMsg(tr('set.importMerged'));
      setImportText('');
    } catch (e: any) {
      setDataMsg(tr('set.importFailed', { msg: e?.message || 'invalid JSON' }));
    }
  };

  const doSync = async () => {
    if (state.settings.offlineSimulated) { setSyncMsg(tr('set.syncOffline')); return; }
    setBusy(true); setSyncMsg(tr('set.syncing'));
    try {
      const res = await syncWithApi(state, apiBase);
      const base = { ...state, outbox: [] as any[], lastSyncAt: new Date().toISOString(), syncCursor: res.cursor };
      const merged = res.changes.length > 0 ? applyPulledChanges(base as any, res.changes) : base;
      dispatch({ type: 'hydrate', payload: merged as any });
      setSyncMsg(tr('set.syncDone', { pushed: res.pushed, pulled: res.pulled }));
    } catch (e: any) {
      setSyncMsg(tr('set.syncFailed', { msg: e?.message || 'unknown error' }));
    } finally { setBusy(false); }
  };

  const Item = ({ label, value }: { label: string; value: string }) => (
    <View style={[styles.item, { borderColor: c.outlineVariant }]}>
      <Text style={{ color: c.outline, fontSize: 12 }}>{label}</Text>
      <Text style={{ color: c.onBackground, fontSize: 15, fontWeight: '600' }}>{value}</Text>
    </View>
  );

  return (
    <ScrollView style={{ flex: 1, backgroundColor: c.background }} contentContainerStyle={{ padding: 16, gap: 12, paddingBottom: 32 }}>
      <Text style={{ color: c.outline, fontSize: 13 }}>{tr('set.subtitle')}</Text>

      <View style={[styles.card, { backgroundColor: c.surfaceLowest, borderColor: c.outlineVariant }]}>
        <Item label={tr('set.business')} value={v.businessName} />
        <Item label={tr('set.owner')} value={v.name} />
        <Item label={tr('set.mobile')} value={v.mobile} />
        <Item label={tr('set.upi')} value={v.upiId || tr('set.notSet')} />
        <Item label={tr('set.language')} value={LANG_LABELS[lang]} />
      </View>

      <View style={[styles.card, { backgroundColor: c.surfaceLowest, borderColor: c.outlineVariant, padding: 14, gap: 10 }]}>
        <Text style={{ color: c.onBackground, fontWeight: '700' }}>{tr('set.language')}</Text>
        <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
          {LANGS.map((l) => (
            <Pressable key={l} onPress={() => dispatch({ type: 'setLang', lang: l })} style={[styles.pill, { backgroundColor: lang === l ? c.primaryContainer : c.surfaceContainer }]}>
              <Text style={{ color: lang === l ? c.onPrimaryContainer : c.onBackground, fontWeight: '700' }}>{LANG_LABELS[l]}</Text>
            </Pressable>
          ))}
        </View>
        <Pressable onPress={() => dispatch({ type: 'toggleOffline' })} style={[styles.action, { backgroundColor: c.surfaceContainer }]}>
          <Text style={{ color: c.onBackground, fontWeight: '600' }}>{state.settings.offlineSimulated ? tr('set.goOnline') : tr('set.simulateOffline')}</Text>
        </Pressable>
        <Text style={{ color: c.outline, fontSize: 12 }}>
          {tr('set.outbox', { n: state.outbox.length, state: state.settings.offlineSimulated ? tr('set.offline') : tr('set.online') })}
        </Text>
      </View>

      <View style={[styles.card, { backgroundColor: c.surfaceLowest, borderColor: c.outlineVariant, padding: 14, gap: 12 }]}>
        <Text style={{ color: c.onBackground, fontWeight: '700', fontSize: 16 }}>{tr('fmt.title')}</Text>
        {([
          { key: 'modern' as const, title: tr('fmt.modern'), hint: tr('fmt.modernHint'), Preview: ModernPreview },
          { key: 'traditional' as const, title: tr('fmt.traditional'), hint: tr('fmt.traditionalHint'), Preview: TraditionalPreview },
        ]).map((opt) => {
          const active = billFormat === opt.key;
          return (
            <Pressable
              key={opt.key}
              onPress={() => dispatch({ type: 'setBillFormat', format: opt.key })}
              accessibilityRole="radio"
              accessibilityState={{ selected: active }}
              accessibilityLabel={opt.title}
              style={[styles.formatCard, { borderColor: active ? c.primaryContainer : c.outlineVariant, backgroundColor: active ? c.secondaryContainer : c.surface }]}
            >
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                <Text style={{ color: c.onBackground, fontWeight: '800', fontSize: 15, flexShrink: 1 }}>{opt.title}</Text>
                {active ? (
                  <View style={[styles.badge, { backgroundColor: c.primaryContainer }]}>
                    <Text style={{ color: c.onPrimaryContainer, fontSize: 10, fontWeight: '800' }}>{tr('fmt.selected')}</Text>
                  </View>
                ) : (
                  <Text style={{ color: c.outline, fontSize: 10, fontWeight: '700' }}>{tr('fmt.tapToUse')}</Text>
                )}
              </View>
              <Text style={{ color: c.outline, fontSize: 12 }}>{opt.hint}</Text>
              <Text style={{ color: c.outline, fontSize: 10, fontWeight: '700', letterSpacing: 0.5 }}>{tr('fmt.sample').toUpperCase()}</Text>
              <opt.Preview />
            </Pressable>
          );
        })}
      </View>

      <View style={[styles.card, { backgroundColor: c.surfaceLowest, borderColor: c.outlineVariant, padding: 14, gap: 10 }]}>
        <Text style={{ color: c.onBackground, fontWeight: '700' }}>{tr('set.syncApi')}</Text>
        <TextInput value={apiBase} onChangeText={setApiBase} placeholder="http://localhost:8080" placeholderTextColor={c.outline} autoCapitalize="none"
          style={{ minHeight: 48, borderWidth: 1, borderColor: c.outlineVariant, borderRadius: 12, paddingHorizontal: 12, color: c.onBackground, backgroundColor: c.surface }} />
        <Pressable onPress={doSync} disabled={busy} style={[styles.action, { backgroundColor: c.primaryContainer, opacity: busy ? 0.7 : 1 }]}>
          <Text style={{ color: c.onPrimaryContainer, fontWeight: '700' }}>{busy ? tr('set.syncing') : tr('set.syncNow')}</Text>
        </Pressable>
        {syncMsg ? <Text style={{ color: c.outline, fontSize: 12 }}>{syncMsg}</Text> : null}
        <Text style={{ color: c.outline, fontSize: 12 }}>{tr('set.lastSync', { v: state.lastSyncAt || tr('set.never') })}</Text>
      </View>

      <View style={[styles.card, { backgroundColor: c.surfaceLowest, borderColor: c.outlineVariant, padding: 14, gap: 10 }]}>
        <Text style={{ color: c.onBackground, fontWeight: '700' }}>{tr('set.backup')}</Text>
        <Pressable onPress={exportJson} style={[styles.action, { backgroundColor: c.secondaryContainer }]}>
          <Text style={{ color: c.onSecondaryContainer, fontWeight: '700' }}>{tr('set.export')}</Text>
        </Pressable>
        <TextInput value={importText} onChangeText={setImportText} placeholder={tr('set.importPlaceholder')} placeholderTextColor={c.outline} multiline
          style={{ minHeight: 100, borderWidth: 1, borderColor: c.outlineVariant, borderRadius: 12, paddingHorizontal: 12, paddingVertical: 10, color: c.onBackground, backgroundColor: c.surface, textAlignVertical: 'top' }} />
        <Pressable onPress={importJson} style={[styles.action, { backgroundColor: c.surfaceContainer }]}>
          <Text style={{ color: c.onBackground, fontWeight: '700' }}>{tr('set.importMerge')}</Text>
        </Pressable>
        {dataMsg ? <Text style={{ color: c.outline, fontSize: 12 }}>{dataMsg}</Text> : null}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: 18, borderWidth: 1, overflow: 'hidden' },
  item: { padding: 14, borderBottomWidth: 1, gap: 4 },
  pill: { minHeight: 48, paddingHorizontal: 16, borderRadius: 999, alignItems: 'center', justifyContent: 'center' },
  action: { minHeight: 48, borderRadius: 12, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 14 },
  formatCard: { borderWidth: 1.5, borderRadius: 14, padding: 12, gap: 8 },
  badge: { borderRadius: 999, paddingHorizontal: 8, paddingVertical: 3 },
});

function ModernPreview() {
  return (
    <View style={{ backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#D5DDE1', borderRadius: 8, padding: 10, gap: 5 }}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', borderBottomWidth: 2, borderColor: '#0F5C6E', paddingBottom: 5 }}>
        <View style={{ width: '46%', height: 7, borderRadius: 2, backgroundColor: '#004352' }} />
        <View style={{ width: 26, height: 9, borderRadius: 5, backgroundColor: '#DDF2EA' }} />
      </View>
      <View style={{ width: '58%', height: 4, borderRadius: 2, backgroundColor: '#9AA7AC', marginTop: 2 }} />
      <View style={{ height: 11, borderRadius: 2, backgroundColor: '#0F5C6E', marginTop: 2 }} />
      {[0, 1, 2, 3].map((i) => (
        <View key={i} style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 8 }}>
          <View style={{ width: '28%', height: 4, borderRadius: 2, backgroundColor: i % 2 ? '#D5DDE1' : '#C3CDD1' }} />
          <View style={{ width: '30%', height: 4, borderRadius: 2, backgroundColor: i % 2 ? '#D5DDE1' : '#C3CDD1' }} />
          <View style={{ width: '14%', height: 4, borderRadius: 2, backgroundColor: i % 2 ? '#D5DDE1' : '#C3CDD1' }} />
        </View>
      ))}
      <View style={{ alignSelf: 'flex-end', width: '46%', gap: 3, marginTop: 3 }}>
        {[0, 1, 2].map((i) => <View key={i} style={{ height: 3, borderRadius: 2, backgroundColor: '#C3CDD1' }} />)}
        <View style={{ height: 6, borderRadius: 2, backgroundColor: '#004352', marginTop: 1 }} />
      </View>
    </View>
  );
}

function TraditionalPreview() {
  const MiniTable = () => (
    <View style={{ flex: 1, borderWidth: 1, borderColor: '#8A8A8A' }}>
      <View style={{ flexDirection: 'row', backgroundColor: '#EAEAEA', borderBottomWidth: 1, borderColor: '#8A8A8A' }}>
        {[1, 1.3, 1.3].map((fl, i) => (
          <View key={i} style={{ flex: fl, height: 8, borderRightWidth: i < 2 ? 1 : 0, borderColor: '#8A8A8A' }} />
        ))}
      </View>
      {Array.from({ length: 7 }).map((_, r) => (
        <View key={r} style={{ flexDirection: 'row', borderTopWidth: r ? 1 : 0, borderColor: '#DEDEDE' }}>
          {[1, 1.3, 1.3].map((fl, i) => (
            <View key={i} style={{ flex: fl, height: 6, borderRightWidth: i < 2 ? 1 : 0, borderColor: '#DEDEDE' }} />
          ))}
        </View>
      ))}
      <View style={{ flexDirection: 'row', backgroundColor: '#F3F3F3', borderTopWidth: 1, borderColor: '#8A8A8A', height: 8 }} />
    </View>
  );
  return (
    <View style={{ backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#D5DDE1', borderRadius: 8, padding: 10, gap: 5 }}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end', borderBottomWidth: 2, borderColor: '#111111', paddingBottom: 5 }}>
        <View style={{ width: '42%', height: 6, borderRadius: 2, backgroundColor: '#111111' }} />
        <View style={{ width: '24%', height: 5, borderRadius: 2, backgroundColor: '#555555' }} />
      </View>
      <View style={{ flexDirection: 'row', gap: 8, marginTop: 2 }}>
        <View style={{ width: '34%', height: 4, borderRadius: 2, backgroundColor: '#B5B5B5' }} />
        <View style={{ width: '22%', height: 4, borderRadius: 2, backgroundColor: '#B5B5B5' }} />
      </View>
      <View style={{ flexDirection: 'row', gap: 6, marginTop: 2 }}>
        <MiniTable />
        <MiniTable />
      </View>
      <View style={{ alignSelf: 'flex-end', width: '46%', gap: 3, marginTop: 3 }}>
        {[0, 1, 2].map((i) => <View key={i} style={{ height: 3, borderRadius: 2, backgroundColor: '#C3CDD1' }} />)}
        <View style={{ height: 6, borderRadius: 2, backgroundColor: '#8A1414', marginTop: 1 }} />
      </View>
    </View>
  );
}
