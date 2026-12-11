import { Tabs } from 'expo-router';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useColorScheme } from 'react-native';
import { colors } from '../../src/theme/tokens';
import { useAppStore } from '../../src/store/AppStore';
import { translate } from '../../src/i18n';

export const unstable_settings = { initialRouteName: 'today' };

export default function TabsLayout() {
  const scheme = useColorScheme();
  const c = colors(scheme === 'dark' ? 'dark' : 'light');
  const { state } = useAppStore();
  const tr = (key: string) => translate(state.vendor.language, key);
  return (
    <Tabs screenOptions={{
      headerStyle: { backgroundColor: c.surface },
      headerTintColor: c.onBackground,
      tabBarActiveTintColor: c.primary,
      tabBarInactiveTintColor: c.outline,
      tabBarStyle: { backgroundColor: c.surfaceLowest, borderTopColor: c.outlineVariant, height: 72, paddingBottom: 10, paddingTop: 8 },
      sceneStyle: { backgroundColor: c.background },
      headerTitleStyle: { fontWeight: '700' },
    }}>
      <Tabs.Screen name="today" options={{ title: tr('tab.today'), tabBarIcon: ({color,size}) => <MaterialCommunityIcons name="cup" size={size} color={color} /> }} />
      <Tabs.Screen name="customers" options={{ title: tr('tab.customers'), tabBarIcon: ({color,size}) => <MaterialCommunityIcons name="account-group-outline" size={size} color={color} /> }} />
      <Tabs.Screen name="billing" options={{ title: tr('tab.billing'), tabBarIcon: ({color,size}) => <MaterialCommunityIcons name="receipt" size={size} color={color} /> }} />
      <Tabs.Screen name="settings" options={{ title: tr('tab.settings'), tabBarIcon: ({color,size}) => <MaterialCommunityIcons name="cog-outline" size={size} color={color} /> }} />
    </Tabs>
  );
}
