import React, { useCallback, useEffect, useRef } from 'react';
import {
  Animated,
  Easing,
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useAppStore } from '../src/store/AppStore';
import { LANGS, LANG_LABELS, translate, type Lang } from '../src/i18n';

const TEAL = '#0F5C6E';
const TEAL_DARK = '#083F4C';
const MIST = '#D7EEF5';
const MIST_SOFT = 'rgba(215,238,245,0.72)';

export default function WelcomeScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { state, dispatch, hydrated } = useAppStore();
  const lang = state.vendor.language;
  const tr = (key: string) => translate(lang, key);
  const launched = useRef(false);
  const autoTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const fade = useRef(new Animated.Value(0)).current;
  const rise = useRef(new Animated.Value(24)).current;

  const enter = useCallback(() => {
    if (launched.current) return;
    launched.current = true;
    if (autoTimer.current) clearTimeout(autoTimer.current);
    router.replace('/today');
  }, [router]);

  const choose = (next: Lang) => {
    dispatch({ type: 'setLang', lang: next });
    // Picking a language means the user is interacting; don't jump away mid-choice.
    if (autoTimer.current) { clearTimeout(autoTimer.current); autoTimer.current = null; }
  };

  // First launch keeps the welcome screen up so language can be chosen.
  const start = () => {
    if (!state.settings.seenWelcome) dispatch({ type: 'markWelcomeSeen' });
    enter();
  };

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fade, { toValue: 1, duration: 520, easing: Easing.out(Easing.cubic), useNativeDriver: true }),
      Animated.timing(rise, { toValue: 0, duration: 620, easing: Easing.out(Easing.cubic), useNativeDriver: true }),
    ]).start();
  }, [fade, rise]);

  useEffect(() => {
    // Wait for saved settings before deciding; first launch stays until "Get started".
    if (!hydrated || !state.settings.seenWelcome) return;
    autoTimer.current = setTimeout(enter, 1400);
    return () => { if (autoTimer.current) clearTimeout(autoTimer.current); };
  }, [hydrated, state.settings.seenWelcome, enter]);

  const animated = { opacity: fade, transform: [{ translateY: rise }] };

  return (
    <View style={styles.root}>
      <StatusBar style="light" />

      {/* Decorative monsoon mist */}
      <View pointerEvents="none" style={[styles.blob, styles.blobTop]} />
      <View pointerEvents="none" style={[styles.blob, styles.blobBottom]} />
      <View pointerEvents="none" style={[styles.blob, styles.blobMid]} />

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={[
          styles.content,
          { paddingTop: Math.max(insets.top, 16) + 18, paddingBottom: Math.max(insets.bottom, 16) + 14 },
        ]}
        showsVerticalScrollIndicator={false}
        bounces={false}
      >
        <Animated.View style={[styles.hero, animated]}>
          <View style={styles.badgeRing}>
            <Image source={require('../assets/icon.png')} style={styles.logo} resizeMode="contain" />
          </View>
          <View style={styles.kicker}>
            <View style={styles.kickerDot} />
            <Text style={styles.kickerText}>SMART MILK</Text>
            <View style={styles.kickerDot} />
          </View>
          <Text style={styles.title}>{tr('welcome.title')}</Text>
          <Text style={styles.tagline}>{tr('welcome.tagline')}</Text>
        </Animated.View>

        <Animated.View style={[styles.features, animated]}>
          <Feature icon="lightning-bolt-outline" text={tr('welcome.f1')} />
          <Feature icon="calendar-month-outline" text={tr('welcome.f2')} />
          <Feature icon="receipt" text={tr('welcome.f3')} />
          <Feature icon="whatsapp" text={tr('welcome.f4')} />
        </Animated.View>

        <Animated.View style={[styles.footer, animated]}>
          <View style={styles.langBlock}>
            <Text style={styles.langLabel}>{tr('welcome.lang')}</Text>
            <View style={styles.langRow}>
              {LANGS.map((l) => {
                const active = lang === l;
                return (
                  <Pressable
                    key={l}
                    accessibilityRole="button"
                    accessibilityState={{ selected: active }}
                    accessibilityLabel={LANG_LABELS[l]}
                    onPress={() => choose(l)}
                    style={({ pressed }) => [styles.langPill, active && styles.langPillActive, pressed && styles.langPillPressed]}
                  >
                    <Text style={[styles.langText, active && styles.langTextActive]}>{LANG_LABELS[l]}</Text>
                  </Pressable>
                );
              })}
            </View>
          </View>

          <Pressable
            accessibilityRole="button"
            accessibilityLabel={tr('welcome.cta')}
            onPress={start}
            style={({ pressed }) => [styles.cta, pressed && styles.ctaPressed]}
          >
            <Text style={styles.ctaText}>{tr('welcome.cta')}</Text>
            <MaterialCommunityIcons name="arrow-right" size={22} color={TEAL} />
          </Pressable>

          <View style={styles.offlineRow}>
            <MaterialCommunityIcons name="cloud-check-outline" size={15} color={MIST_SOFT} />
            <Text style={styles.offlineText}>{tr('welcome.offline')}</Text>
          </View>
        </Animated.View>
      </ScrollView>
    </View>
  );
}

function Feature({ icon, text }: { icon: React.ComponentProps<typeof MaterialCommunityIcons>['name']; text: string }) {
  return (
    <View style={styles.featureRow}>
      <View style={styles.featureIcon}>
        <MaterialCommunityIcons name={icon} size={21} color={MIST} />
      </View>
      <Text style={styles.featureText}>{text}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: TEAL, overflow: 'hidden' },
  scroll: { flex: 1 },
  content: { flexGrow: 1, paddingHorizontal: 26, justifyContent: 'space-between', gap: 22 },

  blob: { position: 'absolute', backgroundColor: 'rgba(215,238,245,0.09)', borderRadius: 999 },
  blobTop: { width: 320, height: 320, top: -130, right: -110 },
  blobBottom: { width: 380, height: 380, bottom: -190, left: -150, backgroundColor: 'rgba(8,63,76,0.35)' },
  blobMid: { width: 160, height: 160, top: '38%', right: -80, backgroundColor: 'rgba(215,238,245,0.06)' },

  hero: { alignItems: 'center', marginTop: 6 },
  badgeRing: {
    padding: 10,
    borderRadius: 36,
    backgroundColor: 'rgba(255,255,255,0.10)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.18)',
    shadowColor: TEAL_DARK,
    shadowOpacity: 0.45,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 10 },
    elevation: 8,
  },
  logo: { width: 104, height: 104, borderRadius: 26 },

  kicker: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 22 },
  kickerDot: { width: 5, height: 5, borderRadius: 3, backgroundColor: MIST },
  kickerText: { color: MIST, fontSize: 11, fontWeight: '800', letterSpacing: 3 },

  title: {
    color: '#FFFFFF',
    fontSize: 36,
    lineHeight: 42,
    fontWeight: '800',
    textAlign: 'center',
    marginTop: 12,
    letterSpacing: -0.5,
  },
  tagline: {
    color: MIST_SOFT,
    fontSize: 15,
    lineHeight: 22,
    textAlign: 'center',
    marginTop: 12,
    maxWidth: 340,
  },

  features: { gap: 12, marginVertical: 8 },
  featureRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  featureIcon: {
    width: 42,
    height: 42,
    borderRadius: 14,
    backgroundColor: 'rgba(255,255,255,0.10)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.12)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  featureText: { color: '#EAF6FA', fontSize: 14.5, lineHeight: 20, flex: 1, fontWeight: '500' },

  footer: { gap: 12 },
  langBlock: { gap: 8 },
  langLabel: { color: MIST_SOFT, fontSize: 12, fontWeight: '700', letterSpacing: 0.4, textAlign: 'center' },
  langRow: { flexDirection: 'row', justifyContent: 'center', gap: 8 },
  langPill: {
    minHeight: 48,
    paddingHorizontal: 18,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.08)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.18)',
  },
  langPillActive: { backgroundColor: '#FFFFFF', borderColor: '#FFFFFF' },
  langPillPressed: { opacity: 0.9 },
  langText: { color: MIST, fontSize: 14, fontWeight: '700' },
  langTextActive: { color: TEAL },

  cta: {
    minHeight: 56,
    borderRadius: 16,
    backgroundColor: '#FFFFFF',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  ctaPressed: { opacity: 0.92, transform: [{ scale: 0.99 }] },
  ctaText: { color: TEAL, fontSize: 17, fontWeight: '800', letterSpacing: 0.2 },

  offlineRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6 },
  offlineText: { color: MIST_SOFT, fontSize: 11.5 },
});
