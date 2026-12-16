import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { CEFR_LEVELS } from '@langlearn/shared';
import {
  Badge,
  Button,
  Card,
  EmptyState,
  ErrorState,
  LoadingState,
  Screen,
} from '../../src/components/ui';
import {
  fetchActiveCurriculum,
  fetchCatalogCurriculum,
  generatePersonalizedCurriculum,
} from '../../src/lib/api';
import { useAppStore } from '../../src/store/appStore';
import { useTheme } from '../../src/theme/ThemeProvider';
import { RADII, SPACING } from '../../src/theme/tokens';

export default function LearnPlanScreen() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { colors } = useTheme();
  const { activeLanguageCode, selectedGoalSlug, dailyGoalMinutes, estimatedLevel } = useAppStore();
  const [tab, setTab] = useState<'plan' | 'catalog'>('catalog');
  const [cefrFilter, setCefrFilter] = useState<string>('ALL');
  const [regenerating, setRegenerating] = useState(false);
  const [regenError, setRegenError] = useState<string | null>(null);

  const curriculumQuery = useQuery({
    queryKey: ['curriculum', activeLanguageCode],
    queryFn: () => fetchActiveCurriculum(activeLanguageCode),
  });

  const catalogQuery = useQuery({
    queryKey: ['catalog_curriculum', activeLanguageCode],
    queryFn: () => fetchCatalogCurriculum(activeLanguageCode),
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

  if (curriculumQuery.isLoading || catalogQuery.isLoading) {
    return <Screen><LoadingState message="Loading curriculum..." /></Screen>;
  }
  if (curriculumQuery.error) {
    return <Screen><ErrorState message={(curriculumQuery.error as Error).message} onRetry={curriculumQuery.refetch} /></Screen>;
  }

  const curriculum = curriculumQuery.data;
  const catalogUnits = catalogQuery.data ?? [];

  return (
    <Screen>
      <View style={styles.tabRow}>
        {(['plan', 'catalog'] as const).map((t) => (
          <Pressable
            key={t}
            onPress={() => setTab(t)}
            style={[
              styles.tabBtn,
              {
                backgroundColor: tab === t ? colors.primary : colors.surfaceElevated,
                borderColor: tab === t ? colors.primary : colors.border,
              },
            ]}
          >
            <Text style={{ color: tab === t ? colors.primaryText : colors.text, fontWeight: '700' }}>
              {t === 'plan' ? 'My Learning Plan' : 'A1–C2 Curriculum'}
            </Text>
          </Pressable>
        ))}
      </View>

      {tab === 'catalog' ? (
        catalogUnits.length === 0 ? (
          <EmptyState
            title="No static catalog for this language yet"
            description="Use My Learning Plan for AI-tailored lessons in this language."
          />
        ) : (
          <>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filterRow}>
              {(['ALL', ...CEFR_LEVELS] as const).map((lvl) => {
                const active = cefrFilter === lvl;
                return (
                  <Pressable
                    key={lvl}
                    onPress={() => setCefrFilter(lvl)}
                    style={[
                      styles.filterPill,
                      {
                        backgroundColor: active ? colors.primary : colors.surfaceElevated,
                        borderColor: active ? colors.primary : colors.border,
                      },
                    ]}
                  >
                    <Text style={{ color: active ? colors.primaryText : colors.text, fontWeight: '700', fontSize: 12 }}>
                      {lvl}
                    </Text>
                  </Pressable>
                );
              })}
            </ScrollView>

            {catalogUnits
              .filter((u: Record<string, unknown>) => cefrFilter === 'ALL' || u.level_code === cefrFilter)
              .map((unit: Record<string, unknown>) => {
                const lessons = Array.isArray(unit.lessons) ? (unit.lessons as Record<string, unknown>[]) : [];
                const commonMistakes = Array.isArray(unit.common_mistakes_json)
                  ? (unit.common_mistakes_json as string[])
                  : [];
                return (
                  <Card key={String(unit.id)}>
                    <View style={styles.rowBetween}>
                      <Text style={[styles.modTitle, { color: colors.text }]}>{String(unit.title)}</Text>
                      <Badge label={`${String(unit.level_code)} • ${String(unit.domain).replace(/_/g, ' ')}`} />
                    </View>
                    <Text style={{ color: colors.textSecondary, fontSize: 13 }}>{String(unit.description)}</Text>
                    {unit.scenario_tag ? (
                      <Badge label={`Scenario: ${String(unit.scenario_tag).replace(/_/g, ' ')}`} tone="neutral" />
                    ) : null}
                    {unit.teaching_explanation ? (
                      <Text style={{ color: colors.textMuted, fontSize: 12 }}>
                        Focus: {String(unit.teaching_explanation)}
                      </Text>
                    ) : null}
                    {commonMistakes.length > 0 ? (
                      <Text style={{ color: colors.warning, fontSize: 12 }}>
                        Watch out: {commonMistakes[0]}
                      </Text>
                    ) : null}
                    {lessons.map((l) => {
                      const unlocked = Boolean(l.unlocked);
                      const passed = Boolean(l.passed);
                      const completed = Boolean(l.completed);
                      return (
                        <Pressable
                          key={String(l.id)}
                          disabled={!unlocked}
                          onPress={() => router.push(`/lesson/${String(l.id)}`)}
                          style={[
                            styles.lessonRow,
                            {
                              backgroundColor: colors.surfaceElevated,
                              borderColor: passed ? colors.success : colors.border,
                              opacity: unlocked ? 1 : 0.55,
                            },
                          ]}
                        >
                          <View style={{ flex: 1 }}>
                            <Text style={{ color: colors.text, fontWeight: '700' }}>{String(l.title)}</Text>
                            <Text style={{ color: colors.textMuted, fontSize: 12 }}>
                              {String(l.objective)} (Pass: ≥{String(l.min_pass_score ?? 70)}%)
                            </Text>
                          </View>
                          <Badge
                            label={
                              passed
                                ? `Passed (${Math.round(Number(l.score ?? 100))}%)`
                                : completed
                                  ? 'Retry (<70%)'
                                  : unlocked
                                    ? 'Open'
                                    : 'Locked'
                            }
                            tone={passed ? 'success' : completed ? 'warning' : unlocked ? 'primary' : 'neutral'}
                          />
                        </Pressable>
                      );
                    })}
                  </Card>
                );
              })}
          </>
        )
      ) : !curriculum ? (
        <EmptyState
          title="No active learning path"
          description="Generate an AI-tailored curriculum with structured modules and exercises."
          actionTitle="Generate Learning Plan"
          onAction={handleRegenerate}
        />
      ) : (
        <>
          <Card>
            <Badge label={`Target: ${String(curriculum.path.target_level_code)}`} />
            <Text style={[styles.pathTitle, { color: colors.text }]}>{String(curriculum.path.title)}</Text>
            <Text style={{ color: colors.textSecondary, fontSize: 13, lineHeight: 19 }}>
              {String(curriculum.path.description)}
            </Text>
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
        </>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  tabRow: { flexDirection: 'row', gap: SPACING.sm },
  tabBtn: { flex: 1, paddingVertical: 10, borderRadius: RADII.md, borderWidth: 1, alignItems: 'center' },
  filterRow: { flexDirection: 'row', gap: SPACING.xs },
  filterPill: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: RADII.full, borderWidth: 1 },
  pathTitle: { fontSize: 20, fontWeight: '800' },
  modTitle: { fontSize: 16, fontWeight: '700', flex: 1 },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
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
