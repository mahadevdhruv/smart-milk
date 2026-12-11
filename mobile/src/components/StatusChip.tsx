import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { colors } from '../theme/tokens';
import { useColorScheme } from 'react-native';
import { useAppStore } from '../store/AppStore';
import { translate } from '../i18n';

type Status = 'delivered' | 'skipped' | 'paused' | 'extra' | 'planned' | 'pending' | 'draft' | 'finalised';

const MAP: Record<Status, { icon: any; key: 'delivered'|'skipped'|'paused'|'extra'|'planned' }> = {
  delivered: { icon: 'check-circle', key: 'delivered' },
  skipped: { icon: 'block-helper', key: 'skipped' },
  paused: { icon: 'pause-circle', key: 'paused' },
  extra: { icon: 'plus-circle', key: 'extra' },
  planned: { icon: 'clock-outline', key: 'planned' },
  pending: { icon: 'clock-alert-outline', key: 'skipped' },
  draft: { icon: 'file-edit-outline', key: 'planned' },
  finalised: { icon: 'lock-check', key: 'delivered' },
};

export function StatusChip({ status, label }: { status: Status; label?: string }) {
  const scheme = useColorScheme();
  const c = colors(scheme === 'dark' ? 'dark' : 'light');
  const { state } = useAppStore();
  const m = MAP[status] || MAP.pending;
  const bg = { delivered: c.deliveredContainer, skipped: c.skippedContainer, paused: c.pausedContainer, extra: c.extraContainer, planned: c.surfaceContainer }[m.key];
  const fg = { delivered: c.delivered, skipped: c.skipped, paused: c.paused, extra: c.extra, planned: c.onBackground }[m.key];
  return (
    <View style={[styles.chip, { backgroundColor: bg }]}> 
      <MaterialCommunityIcons name={m.icon} size={14} color={fg} />
      <Text style={[styles.text, { color: fg }]}>{label || translate(state.vendor.language, `status.${status}`)}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  chip: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 10, paddingVertical: 6, borderRadius: 999, alignSelf: 'flex-start' },
  text: { fontSize: 12, fontWeight: '700' },
});
