import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { getInterfaceStrings, LANGUAGE_CATALOG, SUPPORTED_LANGUAGES } from '@langlearn/shared';
import { Button, Screen } from '../src/components/ui';
import { LangoMascot } from '../src/components/illustrations';
import { useTheme } from '../src/theme/ThemeProvider';
import { useAppStore } from '../src/store/appStore';

export default function WelcomeScreen() {
  const router = useRouter();
  const { colors } = useTheme();
  const { interfaceLocale, setInterfaceLocale } = useAppStore();
  const t = getInterfaceStrings(interfaceLocale);

  return (
    <Screen style={styles.screen}>
      <View style={styles.brandRow}><Text style={[styles.brand, { color: colors.primary }]}>LangLearn</Text><Text style={[styles.languageHint, { color: colors.textMuted }]}>learn by doing</Text></View>
      <View style={[styles.hero, { backgroundColor: colors.primary }]}>
        <View style={styles.heroWords}><Text style={styles.eyebrow}>MEET YOUR GUIDE</Text><Text style={styles.title}>English feels{`\n`}better together.</Text><Text style={styles.subtitle}>A playful path made for your everyday goals.</Text></View>
        <LangoMascot mood="wave" size={170} />
      </View>
      <View style={styles.speech}><Text style={[styles.speechText, { color: colors.text }]}>“Hi! I’m Lango. Let’s make your first English win today.”</Text><View style={[styles.speechTail, { borderTopColor: colors.surface }]} /></View>
      <View style={styles.promiseRow}><Promise icon="sparkles" text="Learn before you test" /><Promise icon="map" text="Explore your world" /><Promise icon="trophy" text="Celebrate progress" /></View>
      <Text style={[styles.chooseLabel, { color: colors.text }]}>Choose your interface language</Text>
      <Text style={[styles.languageNote, { color: colors.textMuted }]}>English is the learning language. This choice sets the language used for guidance and explanations.</Text>
      <View style={styles.localeRow}>{SUPPORTED_LANGUAGES.map((code) => { const active = interfaceLocale === code; return <Pressable key={code} accessibilityRole="button" accessibilityLabel={`Switch interface language to ${LANGUAGE_CATALOG[code].nativeName}`} onPress={() => setInterfaceLocale(code)} style={[styles.localePill, { backgroundColor: active ? colors.primary : colors.surface, borderColor: active ? colors.primary : colors.border }]}><Text style={{ color: active ? colors.primaryText : colors.text, fontSize: 14, fontWeight: '800' }}>{LANGUAGE_CATALOG[code].nativeName}</Text></Pressable>; })}</View>
      <View style={styles.actions}><Button testID="welcome-signup-btn" title={t.signUp} onPress={() => router.push('/(auth)/register')} /><Pressable accessibilityRole="button" testID="welcome-signin-btn" onPress={() => router.push('/(auth)/login')}><Text style={[styles.signIn, { color: colors.primary }]}>{t.signIn}</Text></Pressable></View>
    </Screen>
  );
}

function Promise({ icon, text }: { icon: string; text: string }) { const { colors } = useTheme(); return <View style={styles.promise}><Text style={[styles.promiseIcon, { color: colors.accent }]}>{icon === 'map' ? '↗' : icon === 'trophy' ? '★' : '✦'}</Text><Text style={[styles.promiseText, { color: colors.text }]}>{text}</Text></View>; }

const styles = StyleSheet.create({ screen: { paddingTop: 10, gap: 18 }, brandRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }, brand: { fontSize: 30, fontWeight: '900', letterSpacing: -1.2 }, languageHint: { fontSize: 12, fontWeight: '700' }, hero: { minHeight: 238, borderRadius: 28, padding: 20, flexDirection: 'row', alignItems: 'center', overflow: 'hidden' }, heroWords: { flex: 1, gap: 7 }, eyebrow: { color: 'rgba(255,255,255,0.74)', fontSize: 11, fontWeight: '900', letterSpacing: 1 }, title: { color: '#FFFFFF', fontSize: 30, fontWeight: '900', lineHeight: 33, letterSpacing: -1 }, subtitle: { color: 'rgba(255,255,255,0.86)', fontSize: 14, lineHeight: 19 }, speech: { backgroundColor: '#FFFFFF', borderRadius: 18, padding: 16, borderWidth: 1, borderColor: '#E5E8DA', position: 'relative' }, speechText: { fontSize: 16, fontWeight: '800', lineHeight: 23 }, speechTail: { position: 'absolute', bottom: -9, left: 34, width: 0, height: 0, borderLeftWidth: 10, borderRightWidth: 10, borderTopWidth: 10, borderLeftColor: 'transparent', borderRightColor: 'transparent' }, promiseRow: { flexDirection: 'row', justifyContent: 'space-between', gap: 8 }, promise: { flex: 1, alignItems: 'center', gap: 6 }, promiseIcon: { fontSize: 25, fontWeight: '900' }, promiseText: { textAlign: 'center', fontSize: 11, fontWeight: '800' }, chooseLabel: { fontSize: 17, fontWeight: '900', marginTop: 2 }, languageNote: { fontSize: 12, lineHeight: 17, marginTop: -12 }, localeRow: { flexDirection: 'row', gap: 8 }, localePill: { flex: 1, minHeight: 48, borderRadius: 16, borderWidth: 1, alignItems: 'center', justifyContent: 'center' }, actions: { gap: 14, alignItems: 'center' }, signIn: { fontSize: 14, fontWeight: '800' },
});
