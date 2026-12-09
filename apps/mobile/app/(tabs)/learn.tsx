import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Badge,
  Button,
  Card,
  EmptyState,
  ErrorState,
  LoadingState,
  Screen,
} from '../../src/components/ui';
import { fetchActiveCurriculum, generatePersonalizedCurriculum } from '../../src/lib/api';
import { useAppStore } from '../../src/store/appStore';
import { useTheme } from '../../src/theme/ThemeProvider';
import { RADII, SPACING } from '../../src/theme/tokens';

export default function LearnPlanScreen() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { colors } = useTheme();
  const { activeLanguageCode, selectedGoalSlug, dailyGoalMinutes, estimatedLevel } = useAppStore();
  const [regenerating, setRegenerating] = useState(false);
  const [regenError, setRegenError] = useState<string | null>(null);

  const { data: curriculum, isLoading, error, refetch } = useQuery({
    queryKey: ['curriculum', activeLanguageCode],
    queryFn: () => fetchActiveCurriculum(activeLanguageCode),
  });

  const handleRegenerate = async () => {
    setRegenerating(true);
    setRegenError(null);
    try {
      await generatePersonalizedCurriculum({
        languageCode: activeLanguageCode,
        goalSlug: selectedGoalSlug,
        currentLevel: estimatedLevel,
        dailyMinutes: dailyGoalMinutes,
      });
      await queryClient.invalidateQueries({ queryKey: ['curriculum'] });
    } catch (e) {
      setRegenError((e as Error).message);
    } finally {
      setRegenerating(false);
    }
  };

  if (isLoading) return <Screen><LoadingState message="Loading your learning plan..." /></Screen>;
  if (error) return <Screen><ErrorState message={(error as Error).message} onRetry={refetch} /></Screen>;

  if (!curriculum) {
    return (
      <Screen>
        <EmptyState
          title="No active learning path"
          description="Generate an AI-tailored curriculum with structured modules and exercises."
          actionTitle="Generate Learning Plan"
          onAction={handleRegenerate}
        />
      </Screen>
    );
  }

  const focusAreas = Array.isArray(curriculum.path.focus_areas_json)
    ? (curriculum.path.focus_areas_json as string[])
    : [];

  return (
    <Screen>
      <Card>
        <Badge label={`Target: ${String(curriculum.path.target_level_code)}`} />
        <Text style={[styles.pathTitle, { color: colors.text }]}>{String(curriculum.path.title)}</Text>
        <Text style={{ color: colors.textSecondary, fontSize: 13, lineHeight: 19 }}>
          {String(curriculum.path.description)}
        </Text>
        {focusAreas.length ? (
          <View style={styles.focusRow}>
            {focusAreas.map((area) => (
              <Badge key={area} label={area} tone="neutral" />
            ))}
          </View>
        ) : null}
      </Card>

      {curriculum.modules.map((mod: Record<string, unknown>) => {
        const lessons = Array.isArray(mod.lessons) ? (mod.lessons as Record<string, unknown>[]) : [];
        return (
          <Card key={String(mod.id)}>
            <View style={styles.rowBetween}>
              <Text style={[styles.modTitle, { color: colors.text }]}>{String(mod.title)}</Text>
              <Badge label={String(mod.level_code)} tone="neutral" />
            </View>
            <Text style={{ color: colors.textSecondary, fontSize: 13 }}>{String(mod.objective)}</Text>

            <View style={{ gap: SPACING.xs, marginTop: SPACING.xs }}>
              {lessons.map((lesson) => {
                const prog = Array.isArray(lesson.user_lesson_progress)
                  ? (lesson.user_lesson_progress[0] as Record<string, unknown> | undefined)
                  : undefined;
                const done = prog?.status === 'completed';

                return (
                  <Pressable
                    key={String(lesson.id)}
                    onPress={() => router.push(`/lesson/${String(lesson.id)}`)}
                    style={[
                      styles.lessonRow,
                      {
                        backgroundColor: colors.surfaceElevated,
                        borderColor: done ? colors.success : colors.border,
                      },
                    ]}
                  >
                    <View style={{ flex: 1, gap: 2 }}>
                      <Text style={{ color: colors.text, fontWeight: '700', fontSize: 14 }}>
                        {String(lesson.title)}
                      </Text>
                      <Text style={{ color: colors.textMuted, fontSize: 12 }}>
                        {String(lesson.lesson_type)} • {String(lesson.estimated_minutes)} min
                      </Text>
                    </View>
                    <Badge label={done ? 'Done' : 'Start'} tone={done ? 'success' : 'primary'} />
                  </Pressable>
                );
              })}
            </View>
          </Card>
        );
      })}

      {regenError ? <Text style={{ color: colors.danger, fontSize: 13 }}>{regenError}</Text> : null}

      <Button
        title="Refresh / Adapt Curriculum"
        variant="outline"
        loading={regenerating}
        onPress={handleRegenerate}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  pathTitle: { fontSize: 20, fontWeight: '800' },
  modTitle: { fontSize: 16, fontWeight: '700', flex: 1 },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  focusRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 4 },
  lessonRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: SPACING.md,
    borderRadius: RADII.md,
    borderWidth: 1,
    gap: SPACING.sm,
  },
});
