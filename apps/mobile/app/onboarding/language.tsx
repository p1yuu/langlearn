import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import type { LanguageCode } from '@langlearn/shared';
import { Button, ErrorState, LoadingState, Screen } from '../../src/components/ui';
import { LangoMascot } from '../../src/components/illustrations';
import { fetchLanguages } from '../../src/lib/api';
import { useAppStore } from '../../src/store/appStore';
import { useTheme } from '../../src/theme/ThemeProvider';

export default function LanguageSelectionScreen() {
  const router = useRouter();
  const { colors } = useTheme();
  const { activeLanguageCode, setActiveLanguageCode } = useAppStore();
  const { data: languages, isLoading, error, refetch } = useQuery({ queryKey: ['languages'], queryFn: fetchLanguages });
  if (isLoading) return <Screen><LoadingState message="Lango is opening the language gate…" /></Screen>;
  if (error) return <Screen><ErrorState message={(error as Error).message} onRetry={refetch} /></Screen>;
  return (
    <Screen style={styles.screen}>
      <View style={styles.progressRow}><View style={[styles.progressFill, { backgroundColor: colors.primary }]} /><View style={[styles.progressEmpty, { backgroundColor: colors.border }]} /><View style={[styles.progressEmpty, { backgroundColor: colors.border }]} /></View>
      <View style={styles.intro}><LangoMascot mood="teach" size={112} /><View style={styles.introCopy}><Text style={[styles.kicker, { color: colors.primary }]}>STEP 1 OF 3</Text><Text style={[styles.title, { color: colors.text }]}>What do you want to learn?</Text><Text style={[styles.subtitle, { color: colors.textSecondary }]}>Pick a language and I’ll build your first world around it.</Text></View></View>
      <View style={styles.options}>{(languages ?? []).map((lang: Record<string, unknown>) => { const code = String(lang.code) as LanguageCode; const selected = activeLanguageCode === code; const levels = (lang.available_levels as string[]) ?? ['A1', 'A2', 'B1']; return <Pressable key={code} accessibilityRole="button" accessibilityState={{ selected }} onPress={() => setActiveLanguageCode(code)} style={({ pressed }) => [styles.option, { backgroundColor: selected ? colors.primarySoft : colors.surface, borderColor: selected ? colors.primary : colors.border, transform: [{ scale: pressed ? 0.98 : 1 }] }]}><View style={[styles.languageOrb, { backgroundColor: selected ? colors.primary : colors.surfaceElevated }]}><Text style={{ color: selected ? colors.primaryText : colors.primary, fontSize: 22, fontWeight: '900' }}>{String(lang.native_name).slice(0, 2)}</Text></View><View style={styles.optionCopy}><Text style={[styles.languageName, { color: colors.text }]}>{String(lang.name)}</Text><Text style={{ color: colors.textSecondary, fontSize: 12 }}>{String(lang.native_name)} · {levels.slice(0, 3).join(' · ')}</Text></View>{selected ? <Text style={[styles.check, { color: colors.primary }]}>✓</Text> : null}</Pressable>; })}</View>
      <Button title="Continue →" onPress={() => router.push('/onboarding/goals')} />
    </Screen>
  );
}

const styles = StyleSheet.create({ screen: { paddingTop: 10, gap: 22 }, progressRow: { flexDirection: 'row', gap: 6 }, progressFill: { flex: 1, height: 7, borderRadius: 99 }, progressEmpty: { flex: 1, height: 7, borderRadius: 99 }, intro: { flexDirection: 'row', alignItems: 'center', gap: 12 }, introCopy: { flex: 1, gap: 6 }, kicker: { fontSize: 11, fontWeight: '900', letterSpacing: 1 }, title: { fontSize: 27, fontWeight: '900', lineHeight: 31, letterSpacing: -0.5 }, subtitle: { fontSize: 14, lineHeight: 20 }, options: { gap: 12 }, option: { minHeight: 78, borderWidth: 1.5, borderRadius: 20, padding: 12, flexDirection: 'row', alignItems: 'center', gap: 12 }, languageOrb: { width: 50, height: 50, borderRadius: 25, alignItems: 'center', justifyContent: 'center' }, optionCopy: { flex: 1, gap: 3 }, languageName: { fontSize: 17, fontWeight: '900' }, check: { fontSize: 26, fontWeight: '900' },
});
