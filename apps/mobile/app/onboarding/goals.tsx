import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import { CEFR_LEVELS, type CefrLevel } from '@langlearn/shared';
import { Button, Card, ErrorState, LoadingState, Screen } from '../../src/components/ui';
import { fetchLearningGoals, saveOnboardingSelection } from '../../src/lib/api';
import { useAppStore } from '../../src/store/appStore';
import { useTheme } from '../../src/theme/ThemeProvider';
import { RADII, SPACING } from '../../src/theme/tokens';

const DAILY_OPTIONS = [10, 15, 25, 45];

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
      <Text style={[styles.title, { color: colors.text }]}>Set your learning goals</Text>
      <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
        We will tailor your curriculum and daily pace around your objective.
      </Text>

      <View style={styles.list}>
        {(goals ?? []).map((g: Record<string, unknown>) => {
          const slug = String(g.slug);
          const selected = selectedGoalSlug === slug;
          return (
            <Pressable key={slug} onPress={() => setSelectedGoalSlug(slug)}>
              <Card
                style={{
                  borderColor: selected ? colors.primary : colors.border,
                  borderWidth: selected ? 2 : 1,
                }}
              >
                <Text style={[styles.goalTitle, { color: colors.text }]}>{String(g.title)}</Text>
                <Text style={{ color: colors.textSecondary, fontSize: 13 }}>{String(g.description)}</Text>
              </Card>
            </Pressable>
          );
        })}
      </View>

      <Card>
        <Text style={[styles.sectionLabel, { color: colors.text }]}>Daily study commitment</Text>
        <View style={styles.pillRow}>
          {DAILY_OPTIONS.map((mins) => {
            const active = dailyGoalMinutes === mins;
            return (
              <Pressable
                key={mins}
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
  title: { fontSize: 24, fontWeight: '800' },
  subtitle: { fontSize: 14 },
  list: { gap: SPACING.sm },
  goalTitle: { fontSize: 16, fontWeight: '700' },
  sectionLabel: { fontSize: 15, fontWeight: '700' },
  pillRow: { flexDirection: 'row', flexWrap: 'wrap', gap: SPACING.sm },
  pill: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: RADII.full,
    borderWidth: 1,
  },
});
