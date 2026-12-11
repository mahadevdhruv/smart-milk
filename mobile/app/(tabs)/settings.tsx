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
});
