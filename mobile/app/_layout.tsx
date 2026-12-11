import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useColorScheme } from 'react-native';
import { colors } from '../src/theme/tokens';
import { AppStoreProvider, useAppStore } from '../src/store/AppStore';
import { translate } from '../src/i18n';

export default function RootLayout() {
  return (
    <AppStoreProvider>
      <Shell />
    </AppStoreProvider>
  );
}

function Shell() {
  const scheme = useColorScheme();
  const c = colors(scheme === 'dark' ? 'dark' : 'light');
  const { state } = useAppStore();
  const tr = (key: string) => translate(state.vendor.language, key);
  return (
    <>
      <StatusBar style={scheme === 'dark' ? 'light' : 'dark'} />
      <Stack
        screenOptions={{
          headerStyle: { backgroundColor: c.surface },
          headerTintColor: c.primary,
          headerTitleStyle: { fontWeight: '700' },
          contentStyle: { backgroundColor: c.background },
        }}
      >
        <Stack.Screen name="index" options={{ headerShown: false }} />
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="customer/[id]" options={{ title: tr('screen.customer') }} />
        <Stack.Screen name="bill/[id]" options={{ title: tr('screen.bill') }} />
      </Stack>
    </>
  );
}
