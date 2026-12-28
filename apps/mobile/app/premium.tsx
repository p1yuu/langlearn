import React, { useEffect } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useQuery } from '@tanstack/react-query';
import { Badge, Button, Card, LoadingState, Screen } from '../src/components/ui';
import { fetchProfileBundle } from '../src/lib/api';
import { trackActivationEvent } from '../src/lib/activation';
import { useTheme } from '../src/theme/ThemeProvider';
import { RADII, SPACING } from '../src/theme/tokens';
import { LangoMascot, TreasureChest } from '../src/components/illustrations';
import { Ionicons } from '@expo/vector-icons';

export default function PremiumScreen() {
  const { colors } = useTheme();
  const { data, isLoading } = useQuery({ queryKey: ['profile_bundle'], queryFn: fetchProfileBundle });
  useEffect(() => { void trackActivationEvent('premium_screen_viewed'); }, []);
  if (isLoading) return <Screen><LoadingState message="Loading subscription options..." /></Screen>;
  const subscription = data?.usage;
  return (
    <Screen>
      <View style={[styles.hero, { backgroundColor: colors.primarySoft }]}><View style={{ flex: 1, gap: 5 }}><Text style={[styles.eyebrow, { color: colors.primary }]}>LANGLEARN PLUS</Text><Text style={[styles.title, { color: colors.text }]}>More room to grow</Text><Text style={{ color: colors.textSecondary }}>A calmer path for curious, consistent learners.</Text></View><LangoMascot mood="celebrate" size={92} /></View>
      <View style={[styles.benefits, { backgroundColor: colors.surface, borderColor: colors.border }]}><Text style={[styles.plan, { color: colors.text }]}>Your learning boost</Text>{['Adaptive lessons that follow your weak spots', 'A larger AI Teacher practice allowance', 'Speech and writing studios with deeper feedback'].map((item) => <View key={item} style={styles.benefit}><Ionicons name="checkmark-circle" size={20} color={colors.primary} /><Text style={{ color: colors.textSecondary, flex: 1 }}>{item}</Text></View>)}</View>
      <Card>
        <View style={styles.row}><Text style={{ color: colors.text, fontWeight: '800' }}>Current plan</Text><Badge label="Synthetic / local" tone="neutral" /></View>
        <Text style={{ color: colors.textSecondary }}>AI quota: {Number(subscription?.daily_ai_requests_used ?? 0)} / {Number(subscription?.daily_ai_requests_limit ?? 30)} today</Text>
      </Card>
      <View style={[styles.reward, { backgroundColor: colors.warningSoft }]}><TreasureChest open size={64} /><View style={{ flex: 1 }}><Text style={{ color: colors.text, fontWeight: '900' }}>A little reward chest</Text><Text style={{ color: colors.textSecondary, fontSize: 12 }}>Pricing is intentionally disabled in this local demo.</Text></View></View>
      <Button title="Checkout unavailable in local mode" disabled onPress={() => undefined} />
    </Screen>
  );
}
const styles = StyleSheet.create({ hero: { borderRadius: RADII.lg, padding: SPACING.md, flexDirection: 'row', alignItems: 'center' }, eyebrow: { fontSize: 11, fontWeight: '900', letterSpacing: 1 }, title: { fontSize: 26, fontWeight: '900' }, plan: { fontSize: 18, fontWeight: '800' }, row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }, benefits: { borderWidth: 1, borderRadius: RADII.lg, padding: SPACING.md, gap: SPACING.sm }, benefit: { flexDirection: 'row', alignItems: 'center', gap: SPACING.sm }, reward: { borderRadius: RADII.lg, padding: SPACING.md, flexDirection: 'row', alignItems: 'center', gap: SPACING.sm },
  // Keep spacing tokenized so web and native renders remain consistent.
  gap: { gap: SPACING.sm },
});
