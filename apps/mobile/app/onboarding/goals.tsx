import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import { CEFR_LEVELS, type CefrLevel } from '@langlearn/shared';
import { Button, Card, ErrorState, LoadingState, Screen } from '../../src/components/ui';
import { fetchLearningGoals, saveOnboardingSelection } from '../../src/lib/api';
import { useAppStore, type LearningField } from '../../src/store/appStore';
import { useTheme } from '../../src/theme/ThemeProvider';
import { RADII, SPACING } from '../../src/theme/tokens';
import { LangoMascot } from '../../src/components/illustrations';
import { Ionicons } from '@expo/vector-icons';

const DAILY_OPTIONS = [10, 15, 25, 45];
const FIELDS: { code: LearningField; title: string; detail: string }[] = [
  { code: 'general', title: 'General English', detail: 'Everyday conversations' },
  { code: 'business', title: 'Business', detail: 'Meetings and emails' },
  { code: 'medical', title: 'Medical', detail: 'Patients and clinical terms' },
  { code: 'software', title: 'Software & IT', detail: 'Docs and interviews' },
  { code: 'cybersecurity', title: 'Cybersecurity', detail: 'Incidents and risk' },
  { code: 'academic', title: 'Academic', detail: 'Research and lectures' },
  { code: 'tourism', title: 'Travel & Tourism', detail: 'Bookings and guests' },
];

export default function GoalsOnboardingScreen() {
  const router = useRouter();
  const { colors } = useTheme();
  const {
    activeLanguageCode,
    interfaceLocale,
    selectedGoalSlug,
    setSelectedGoalSlug,
    dailyGoalMinutes,
    setDailyGoalMinutes,
    estimatedLevel,
    setEstimatedLevel,
    learningField,
    setLearningField,
  } = useAppStore();

  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  const { data: goals, isLoading, error, refetch } = useQuery({
    queryKey: ['learning_goals'],
    queryFn: fetchLearningGoals,
  });

  const handleContinue = async () => {
    setSaving(true);
    setSaveError(null);
    try {
      await saveOnboardingSelection({
        languageCode: activeLanguageCode,
        goalSlug: selectedGoalSlug,
        dailyGoalMinutes,
        interfaceLocale,
        learningField,
      });
      router.push('/onboarding/placement');
    } catch (e) {
      setSaveError((e as Error).message);
    } finally {
      setSaving(false);
    }
  };

  if (isLoading) return <Screen><LoadingState message="Loading learning goals..." /></Screen>;
  if (error) return <Screen><ErrorState message={(error as Error).message} onRetry={refetch} /></Screen>;

  return (
    <Screen>
      <View style={[styles.hero, { backgroundColor: colors.primarySoft }]}>
        <View style={{ flex: 1, gap: 5 }}><Text style={[styles.eyebrow, { color: colors.primary }]}>STEP 2 OF 3</Text><Text style={[styles.title, { color: colors.text }]}>Choose your adventure</Text><Text style={[styles.subtitle, { color: colors.textSecondary }]}>Lango will build a tiny daily journey around your goal.</Text></View>
        <LangoMascot mood="wave" size={96} />
      </View>

      <View style={styles.sectionIntro}><Text style={[styles.sectionLabel, { color: colors.text }]}>What brings you here?</Text><Text style={{ color: colors.textMuted, fontSize: 12 }}>Pick one. You can change it anytime.</Text></View>
      <View style={styles.list}>
        {(goals ?? []).map((g: Record<string, unknown>) => {
          const slug = String(g.slug);
          const selected = selectedGoalSlug === slug;
          return (
            <Pressable
              key={slug}
              accessibilityRole="button"
              accessibilityLabel={`${String(g.title)}. ${String(g.description)}`}
              accessibilityState={{ selected }}
              onPress={() => setSelectedGoalSlug(slug)}
            >
              <View
                style={{
                  ...styles.goalCard,
                  backgroundColor: selected ? colors.primarySoft : colors.surface,
                  borderColor: selected ? colors.primary : colors.border,
                  borderWidth: selected ? 2 : 1,
                }}
              >
                <View style={[styles.goalIcon, { backgroundColor: selected ? colors.primary : colors.surfaceElevated }]}><Ionicons name={selected ? 'checkmark' : 'sparkles'} size={18} color={selected ? colors.primaryText : colors.primary} /></View>
                <View style={{ flex: 1, gap: 2 }}><Text style={[styles.goalTitle, { color: colors.text }]}>{String(g.title)}</Text><Text style={{ color: colors.textSecondary, fontSize: 13 }}>{String(g.description)}</Text></View>
                {selected ? <Ionicons name="checkmark-circle" size={22} color={colors.primary} /> : null}
              </View>
            </Pressable>
          );
        })}
      </View>

      <Card>
        <Text style={[styles.sectionLabel, { color: colors.text }]}>Choose your learning path</Text>
        <Text style={{ color: colors.textMuted, fontSize: 12 }}>You can switch fields later. Each path has its own vocabulary and scenarios.</Text>
        <View style={styles.fieldGrid}>
          {FIELDS.map((field) => {
            const active = learningField === field.code;
            return <Pressable key={field.code} accessibilityRole="button" accessibilityLabel={`${field.title}: ${field.detail}`} accessibilityState={{ selected: active }} onPress={() => setLearningField(field.code)} style={[styles.fieldCard, { borderColor: active ? colors.primary : colors.border, backgroundColor: active ? colors.primary + '18' : colors.surfaceElevated }]}><Text style={{ color: colors.text, fontWeight: '700' }}>{field.title}</Text><Text style={{ color: colors.textMuted, fontSize: 11 }}>{field.detail}</Text></Pressable>;
          })}
        </View>
      </Card>

      <Card>
        <Text style={[styles.sectionLabel, { color: colors.text }]}>Daily study commitment</Text>
        <View style={styles.pillRow}>
          {DAILY_OPTIONS.map((mins) => {
            const active = dailyGoalMinutes === mins;
            return (
              <Pressable
                key={mins}
                accessibilityRole="button"
                accessibilityLabel={`${mins} minutes per day`}
                accessibilityState={{ selected: active }}
                onPress={() => setDailyGoalMinutes(mins)}
                style={[
                  styles.pill,
                  {
                    backgroundColor: active ? colors.primary : colors.surfaceElevated,
                    borderColor: active ? colors.primary : colors.border,
                  },
                ]}
              >
                <Text style={{ color: active ? colors.primaryText : colors.text, fontWeight: '600' }}>
                  {mins} min/day
                </Text>
              </Pressable>
            );
          })}
        </View>
      </Card>

      <Card>
        <Text style={[styles.sectionLabel, { color: colors.text }]}>Self-estimated level</Text>
        <Text style={{ color: colors.textMuted, fontSize: 12 }}>
          Your next step is a quick placement test to verify your actual CEFR level.
        </Text>
        <View style={styles.pillRow}>
          {CEFR_LEVELS.map((lvl: CefrLevel) => {
            const active = estimatedLevel === lvl;
            return (
              <Pressable
                key={lvl}
                accessibilityRole="button"
                accessibilityLabel={`Self-estimated level ${lvl}`}
                accessibilityState={{ selected: active }}
                onPress={() => setEstimatedLevel(lvl)}
                style={[
                  styles.pill,
                  {
                    backgroundColor: active ? colors.primary : colors.surfaceElevated,
                    borderColor: active ? colors.primary : colors.border,
                  },
                ]}
              >
                <Text style={{ color: active ? colors.primaryText : colors.text, fontWeight: '700' }}>
                  {lvl}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </Card>

      {saveError ? <Text style={{ color: colors.danger }}>{saveError}</Text> : null}

      <Button title="Start Placement Assessment" loading={saving} onPress={handleContinue} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  hero: { borderRadius: RADII.lg, padding: SPACING.md, flexDirection: 'row', alignItems: 'center', overflow: 'hidden' },
  eyebrow: { fontSize: 11, fontWeight: '900', letterSpacing: 1 },
  title: { fontSize: 26, fontWeight: '900' },
  subtitle: { fontSize: 14 },
  sectionIntro: { gap: 3 },
  list: { gap: SPACING.sm },
  goalCard: { minHeight: 66, borderRadius: RADII.md, padding: SPACING.sm, flexDirection: 'row', alignItems: 'center', gap: SPACING.sm },
  goalIcon: { width: 34, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center' },
  goalTitle: { fontSize: 15, fontWeight: '800' },
  sectionLabel: { fontSize: 15, fontWeight: '700' },
  pillRow: { flexDirection: 'row', flexWrap: 'wrap', gap: SPACING.sm },
  pill: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: RADII.full,
    borderWidth: 1,
  },
  fieldGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: SPACING.sm },
  fieldCard: { width: '47%', minHeight: 64, padding: 10, borderRadius: RADII.md, borderWidth: 1, gap: 4 },
});
