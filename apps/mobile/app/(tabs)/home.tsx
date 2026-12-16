import React, { useEffect } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import { getInterfaceStrings, LANGUAGE_CATALOG, type CefrLevel, type LanguageCode } from '@langlearn/shared';
import {
  Badge,
  Button,
  Card,
  EmptyState,
  ErrorState,
  LoadingState,
  ProgressBar,
  Screen,
} from '../../src/components/ui';
import { fetchActiveCurriculum, fetchProfileBundle, fetchRecommendationsAndContext } from '../../src/lib/api';
import { useAppStore } from '../../src/store/appStore';
import { useTheme } from '../../src/theme/ThemeProvider';
import { SPACING } from '../../src/theme/tokens';

export default function HomeScreen() {
  const router = useRouter();
  const { colors } = useTheme();
  const {
    activeLanguageCode,
    interfaceLocale,
    setActiveLanguageCode,
    setInterfaceLocale,
    setDailyGoalMinutes,
    setEstimatedLevel,
  } = useAppStore();
  const t = getInterfaceStrings(interfaceLocale);

  const profileQuery = useQuery({
    queryKey: ['profile_bundle'],
    queryFn: fetchProfileBundle,
  });

  useEffect(() => {
    const bundle = profileQuery.data;
    if (!bundle) return;
    if (bundle.profile?.interface_language_code) {
      setInterfaceLocale(bundle.profile.interface_language_code as LanguageCode);
    }
    if (bundle.profile?.daily_goal_minutes) {
      setDailyGoalMinutes(Number(bundle.profile.daily_goal_minutes));
    }
    const langObj = bundle.activeLanguageProfile?.languages as { code?: string } | null | undefined;
    if (langObj?.code) {
      setActiveLanguageCode(langObj.code as LanguageCode);
    }
    if (bundle.activeLanguageProfile?.current_level_code) {
      setEstimatedLevel(bundle.activeLanguageProfile.current_level_code as CefrLevel);
    }
  }, [profileQuery.data, setActiveLanguageCode, setDailyGoalMinutes, setEstimatedLevel, setInterfaceLocale]);

  const curriculumQuery = useQuery({
    queryKey: ['curriculum', activeLanguageCode],
    queryFn: () => fetchActiveCurriculum(activeLanguageCode),
  });

  const recsQuery = useQuery({
    queryKey: ['recommendations', activeLanguageCode],
    queryFn: () => fetchRecommendationsAndContext(activeLanguageCode),
  });

  if (profileQuery.isLoading || curriculumQuery.isLoading) {
    return <Screen><LoadingState message="Loading your dashboard..." /></Screen>;
  }

  if (profileQuery.error) {
    return <Screen><ErrorState message={(profileQuery.error as Error).message} onRetry={profileQuery.refetch} /></Screen>;
  }

  const profile = profileQuery.data?.profile;
  const streak = profileQuery.data?.streak;
  const langProfile = profileQuery.data?.activeLanguageProfile;
  const curriculum = curriculumQuery.data;

  const currentLevel = String(langProfile?.current_level_code ?? 'A1');
  const langName = LANGUAGE_CATALOG[activeLanguageCode]?.name ?? 'English';

  // Find next incomplete lesson
  const allLessons = (curriculum?.modules ?? []).flatMap((m: Record<string, unknown>) =>
    Array.isArray(m.lessons) ? (m.lessons as Record<string, unknown>[]) : []
  );
  const nextLesson = allLessons.find((l) => {
    const prog = Array.isArray(l.user_lesson_progress) ? l.user_lesson_progress[0] : null;
    return !prog || prog.status !== 'completed';
  }) ?? allLessons[0];

  const completedCount = allLessons.filter((l) => {
    const prog = Array.isArray(l.user_lesson_progress) ? l.user_lesson_progress[0] : null;
    return prog?.status === 'completed';
  }).length;

  const progressPct = allLessons.length ? Math.round((completedCount / allLessons.length) * 100) : 0;

  return (
    <Screen>
      <View style={styles.headerRow}>
        <View style={{ gap: 2 }}>
          <Text style={[styles.greeting, { color: colors.text }]}>
            Hello{profile?.display_name ? `, ${String(profile.display_name)}` : ''}
          </Text>
          <Text style={{ color: colors.textSecondary, fontSize: 14 }}>
            Learning {langName} • CEFR {currentLevel}
          </Text>
        </View>
        <Badge label={`${currentLevel} Track`} />
      </View>

      <View style={styles.statsGrid}>
        <Card style={styles.statCard}>
          <Text style={[styles.statValue, { color: colors.primary }]}>
            {Number(streak?.current_streak ?? 0)}
          </Text>
          <Text style={{ color: colors.textMuted, fontSize: 12 }}>{t.streak}</Text>
        </Card>
        <Card style={styles.statCard}>
          <Text style={[styles.statValue, { color: colors.success }]}>
            {Number(streak?.total_xp ?? 0)}
          </Text>
          <Text style={{ color: colors.textMuted, fontSize: 12 }}>{t.totalXp}</Text>
        </Card>
        <Card style={styles.statCard}>
          <Text style={[styles.statValue, { color: colors.accent }]}>
            {Number(profile?.daily_goal_minutes ?? 15)}m
          </Text>
          <Text style={{ color: colors.textMuted, fontSize: 12 }}>{t.dailyGoal}</Text>
        </Card>
      </View>

      {!profile?.onboarding_completed ? (
        <Card>
          <Text style={[styles.cardTitle, { color: colors.text }]}>Complete your setup</Text>
          <Text style={{ color: colors.textSecondary, fontSize: 14 }}>
            Select your target language, learning goal, and take a short A1–C2 placement assessment.
          </Text>
          <Button title="Start Onboarding" onPress={() => router.push('/onboarding/language')} />
        </Card>
      ) : null}

      {curriculum ? (
        <Card>
          <Badge label="Active Plan" tone="success" />
          <Text style={[styles.cardTitle, { color: colors.text }]}>
            {String(curriculum.path.title)}
          </Text>
          <Text style={{ color: colors.textSecondary, fontSize: 13 }}>
            {completedCount} of {allLessons.length} lessons completed ({progressPct}%)
          </Text>
          <ProgressBar value={progressPct} />
          {nextLesson ? (
            <Button
              title={`${t.continueLearning}: ${String(nextLesson.title)}`}
              onPress={() => router.push(`/lesson/${String(nextLesson.id)}`)}
            />
          ) : null}
        </Card>
      ) : (
        <EmptyState
          title="No learning plan yet"
          description="Take the placement assessment or generate an AI-personalized curriculum."
          actionTitle="Setup Learning Plan"
          onAction={() => router.push('/onboarding/language')}
        />
      )}

      <Card>
        <Text style={[styles.cardTitle, { color: colors.text }]}>Daily Practice Studios</Text>
        <Text style={{ color: colors.textSecondary, fontSize: 13 }}>
          {recsQuery.data?.recommendations?.[0]
            ? `Recommended: ${String(recsQuery.data.recommendations[0].title)} — ${String(recsQuery.data.recommendations[0].reason)}`
            : `Practice vocabulary, writing, speaking, and AI conversation at your ${currentLevel} level.`}
        </Text>
        <View style={{ gap: SPACING.xs }}>
          {recsQuery.data?.context?.recommendedNextLesson ? (
            <Button
              title={`Next Curriculum: ${recsQuery.data.context.recommendedNextLesson.title}`}
              variant="primary"
              onPress={() => router.push(`/lesson/${recsQuery.data!.context.recommendedNextLesson!.id}`)}
            />
          ) : null}
          <Button
            title={`Vocabulary SRS (${recsQuery.data?.context?.dueVocabCount ?? 0} due)`}
            variant="secondary"
            onPress={() => router.push('/practice/vocabulary')}
          />
          <Button
            title="Writing Intelligence Studio"
            variant="secondary"
            onPress={() => router.push('/practice/writing')}
          />
          <Button
            title="Speaking Practice"
            variant="secondary"
            onPress={() => router.push('/practice/speaking')}
          />
          <Button
            title="Open AI Teacher 2.0"
            variant="outline"
            onPress={() => router.push('/(tabs)/tutor')}
          />
        </View>
      </Card>
    </Screen>
  );
}

const styles = StyleSheet.create({
  headerRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  greeting: { fontSize: 24, fontWeight: '800' },
  statsGrid: { flexDirection: 'row', gap: SPACING.sm },
  statCard: { flex: 1, alignItems: 'center', paddingVertical: SPACING.md },
  statValue: { fontSize: 22, fontWeight: '800' },
  cardTitle: { fontSize: 17, fontWeight: '700' },
});
