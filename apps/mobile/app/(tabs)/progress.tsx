import React, { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useQuery } from '@tanstack/react-query';
import { buildLearningDna, buildRoadmap, calculateLearningValue, calculateProgressIntelligence, type SkillMasteryState } from '@langlearn/shared';
import { Badge, Button, Card, EmptyState, ErrorState, Input, LoadingState, Screen } from '../../src/components/ui';
import { ProgressRing, SkillBars, SkillRadar } from '../../src/components/charts';
import { fetchLeaderboard, fetchProgressOverview, saveStudyPlan } from '../../src/lib/api';
import { useAppStore } from '../../src/store/appStore';
import { useTheme } from '../../src/theme/ThemeProvider';

export default function ProgressScreen() {
  const { colors } = useTheme();
  const languageCode = useAppStore((s) => s.activeLanguageCode);
  const [objective, setObjective] = useState('daily conversation');
  const [dailyMinutes, setDailyMinutes] = useState('30');
  const [studyDays, setStudyDays] = useState('5');
  const [weeks, setWeeks] = useState('8');
  const [savingPlan, setSavingPlan] = useState(false);
  const [planSaved, setPlanSaved] = useState(false);
  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ['progress_overview'],
    queryFn: fetchProgressOverview,
  });
  const leaderboardQuery = useQuery({
    queryKey: ['leaderboard'],
    queryFn: () => fetchLeaderboard(10),
  });

  if (isLoading) return <Screen><LoadingState message="Analyzing learning intelligence..." /></Screen>;
  if (error) return <Screen><ErrorState message={(error as Error).message} onRetry={refetch} /></Screen>;

  const streak = data?.streak;
  const weakAreas = data?.weakAreas ?? [];
  const vocabulary = data?.vocabulary ?? [];
  const placements = data?.recentPlacements ?? [];
  const skillMasteryRows = data?.skillMastery ?? [];
  const achievements = data?.achievements ?? [];

  const mappedSkills: SkillMasteryState[] = skillMasteryRows.map((s: Record<string, unknown>) => ({
    skillArea: String(s.skill_area),
    objectiveKey: String(s.objective_key ?? 'overall'),
    masteryScore: Number(s.mastery_score ?? 0),
    accuracyRate: Number(s.accuracy_rate ?? 0),
    attemptsCount: Number(s.attempts_count ?? 0),
    recentScore: Number(s.recent_score ?? 0),
    historicalScore: Number(s.historical_score ?? 0),
    difficultyLevel: Number(s.difficulty_level ?? 2),
    confidenceScore: Number(s.confidence_score ?? 0.5),
    consecutiveSuccesses: Number(s.consecutive_successes ?? 0),
    consecutiveFailures: Number(s.consecutive_failures ?? 0),
    lastPracticedAt: s.last_practiced_at ? String(s.last_practiced_at) : null,
  }));

  const matureOrReview = vocabulary.filter((v: Record<string, unknown>) =>
    v.srs_state === 'mature' || v.srs_state === 'review'
  ).length;

  const intel = calculateProgressIntelligence({
    skills: mappedSkills,
    vocabTotal: vocabulary.length,
    vocabMatureOrReview: matureOrReview,
  });
  const dna = buildLearningDna(mappedSkills.map((s) => ({
    skill: s.skillArea as 'vocabulary' | 'grammar' | 'reading' | 'writing' | 'listening' | 'speaking',
    score: s.masteryScore,
    source: 'skill_mastery',
    observedAt: s.lastPracticedAt ?? undefined,
  })));
  const studyPlan = calculateLearningValue(30, 5, 1);
  const mistakes = data?.mistakes ?? [];
  const plan = buildRoadmap({ objective, dailyMinutes: Number(dailyMinutes) || 0, studyDays: Number(studyDays) || 0, weeks: Number(weeks) || 0, lessons: [], weakAreas: intel.weakestSkills.map((item) => item.skill) });
  const leaderboard = leaderboardQuery.data ?? [];
  const chartSkills = mappedSkills.map((skill) => ({
    label: skill.skillArea,
    value: skill.masteryScore,
  }));

  return (
    <Screen>
      <View style={styles.titleBlock}>
        <Text style={[styles.title, { color: colors.text }]}>Learning Intelligence</Text>
        <Text style={[styles.subtitle, { color: colors.textSecondary }]}>A clear view of how your English is growing.</Text>
      </View>

      <Card style={{ ...styles.heroCard, backgroundColor: colors.primarySoft, borderColor: colors.primarySoft }} accessibilityLabel="Proficiency overview chart">
        <View style={styles.heroRow}>
          <ProgressRing value={intel.overallProficiencyScore} colors={colors} />
          <View style={styles.heroCopy}>
            <Badge label={`CEFR ${intel.estimatedCefr}`} tone="primary" />
            <Text style={[styles.heroTitle, { color: colors.text }]}>Your learning momentum</Text>
            <Text style={[styles.heroText, { color: colors.textSecondary }]}>Keep your weakest skill in the next practice session for faster progress.</Text>
          </View>
        </View>
        <View style={styles.metricRow}>
          <View style={styles.metric}><Text style={[styles.metricValue, { color: colors.text }]}>{intel.grammarMastery}%</Text><Text style={[styles.metricLabel, { color: colors.textSecondary }]}>Grammar</Text></View>
          <View style={styles.metric}><Text style={[styles.metricValue, { color: colors.text }]}>{intel.vocabularyRetentionRate}%</Text><Text style={[styles.metricLabel, { color: colors.textSecondary }]}>Retention</Text></View>
          <View style={styles.metric}><Text style={[styles.metricValue, { color: colors.text }]}>{Number(streak?.current_streak ?? 0)}d</Text><Text style={[styles.metricLabel, { color: colors.textSecondary }]}>Streak</Text></View>
          <View style={styles.metric}><Text style={[styles.metricValue, { color: colors.text }]}>{Number(streak?.total_xp ?? 0)}</Text><Text style={[styles.metricLabel, { color: colors.textSecondary }]}>XP</Text></View>
        </View>
      </Card>

      <Card accessibilityLabel="Skill balance chart">
        <View style={styles.rowBetween}>
          <View><Text style={[styles.sectionTitle, { color: colors.text }]}>Skill balance</Text><Text style={[styles.cardHint, { color: colors.textMuted }]}>See where your practice is strongest.</Text></View>
          <Badge label={`${data?.completedLessonsCount ?? 0} lessons`} tone="neutral" />
        </View>
        <SkillRadar skills={chartSkills} colors={colors} />
      </Card>

      <Card accessibilityLabel="Personal Learning DNA">
        <Text style={[styles.sectionTitle, { color: colors.text }]}>Personal Learning DNA</Text>
        <Text style={{ color: colors.textMuted, fontSize: 12 }}>Evidence-backed skill summary; insufficient data remains unknown.</Text>
        {Object.entries(dna.skills).map(([skill, value]) => (
          <View key={skill} style={styles.rowBetween}>
            <Text style={{ color: colors.textSecondary, textTransform: 'capitalize' }}>{skill}</Text>
            <Text style={{ color: colors.text, fontWeight: '700' }}>{value.score === null ? 'Unknown' : `${Math.round(value.score)}% (${value.sampleCount})`}</Text>
          </View>
        ))}
        <Badge label={dna.recommendedFocus ? `Recommended focus: ${dna.recommendedFocus}` : 'More evidence needed'} tone="warning" />
      </Card>

      <Card accessibilityLabel="Learning Value Calculator">
        <Text style={[styles.sectionTitle, { color: colors.text }]}>Study Plan Calculator</Text>
        <Input label="Goal" value={objective} onChangeText={setObjective} />
        <Input label="Daily minutes" value={dailyMinutes} onChangeText={setDailyMinutes} keyboardType="number-pad" />
        <Input label="Study days / week" value={studyDays} onChangeText={setStudyDays} keyboardType="number-pad" />
        <Input label="Weeks" value={weeks} onChangeText={setWeeks} keyboardType="number-pad" />
        <Text style={{ color: colors.textSecondary }}>30 min × 5 days × 8 weeks reference = {studyPlan.plannedSessions} sessions • {studyPlan.plannedHours} hours</Text>
        <Text style={{ color: colors.text, fontWeight: '700' }}>{plan.activities.length} planned sessions • {plan.plannedStudyMinutes} minutes • {plan.plannedStudyHours} hours</Text>
        <Button title={savingPlan ? 'Saving...' : planSaved ? 'Plan saved' : 'Save study plan'} disabled={savingPlan} onPress={async () => { setSavingPlan(true); try { await saveStudyPlan({ languageCode, objective, dailyMinutes: Number(dailyMinutes) || 0, studyDays: Number(studyDays) || 0, weeks: Number(weeks) || 0, plan, plannedMinutes: plan.plannedStudyMinutes }); setPlanSaved(true); } finally { setSavingPlan(false); } }} />
        <Text style={{ color: colors.textMuted, fontSize: 12 }}>Planning arithmetic only; it does not estimate fluency or learning acceleration.</Text>
      </Card>

      <Card accessibilityLabel="Local cohort leaderboard">
        <View style={styles.rowBetween}>
          <Text style={[styles.sectionTitle, { color: colors.text }]}>Cohort leaderboard</Text>
          <Badge label="Local demo" tone="neutral" />
        </View>
        <Text style={{ color: colors.textMuted, fontSize: 12 }}>Ranked by persisted XP, then current streak. No email or private identifiers are shown.</Text>
        {leaderboardQuery.isLoading ? <LoadingState message="Loading leaderboard..." /> : leaderboardQuery.error ? (
          <Text style={{ color: colors.textMuted, fontSize: 13 }}>Leaderboard unavailable in this environment.</Text>
        ) : leaderboard.length === 0 ? (
          <Text style={{ color: colors.textMuted, fontSize: 13 }}>Complete a lesson to join the cohort.</Text>
        ) : leaderboard.map((row) => (
          <View key={`${row.rank}-${row.learner_name}`} style={[styles.rowBetween, row.is_you && { backgroundColor: colors.surfaceElevated, padding: 8, borderRadius: 8 }]}>
            <Text style={{ color: colors.text, fontWeight: row.is_you ? '800' : '600' }}>{row.rank}. {row.is_you ? 'You' : row.learner_name}</Text>
            <Text style={{ color: colors.textSecondary }}>{row.total_xp} XP • {row.current_streak}d</Text>
          </View>
        ))}
      </Card>

      <Card accessibilityLabel="Mistake Intelligence">
        <Text style={[styles.sectionTitle, { color: colors.text }]}>Mistake Intelligence</Text>
        {mistakes.length === 0 ? <Text style={{ color: colors.textMuted }}>No persisted recurring mistakes yet.</Text> : mistakes.map((mistake: Record<string, unknown>) => <View key={String(mistake.id)} style={styles.rowBetween}><Text style={{ color: colors.textSecondary }}>{String(mistake.topic_key)} • {String(mistake.mistake_type)}</Text><Badge label={`${String(mistake.occurrence_count)}x`} tone="warning" /></View>)}
      </Card>

      <Card>
        <View style={styles.rowBetween}><View><Text style={[styles.sectionTitle, { color: colors.text }]}>Mastery by skill</Text><Text style={[styles.cardHint, { color: colors.textMuted }]}>Your latest evidence, at a glance.</Text></View><Badge label="Live" tone="success" /></View>
        <SkillBars skills={chartSkills} colors={colors} />
      </Card>

      <Card>
        <Text style={[styles.sectionTitle, { color: colors.text }]}>Why & What to Study Next</Text>
        {weakAreas.length === 0 && intel.weakestSkills.length === 0 ? (
          <Text style={{ color: colors.textMuted, fontSize: 13 }}>
            No active weak areas. Keep advancing to higher CEFR modules!
          </Text>
        ) : (
          <>
            {weakAreas.map((w: Record<string, unknown>) => (
              <View key={String(w.id)} style={styles.rowBetween}>
                <Text style={{ color: colors.textSecondary }}>{String(w.topic_label)}</Text>
                <Badge label={`${String(w.mistake_count)}x review`} tone="warning" />
              </View>
            ))}
            {intel.weakestSkills.map((ws) => (
              <Text key={ws.skill} style={{ color: colors.textMuted, fontSize: 12 }}>
                • {ws.skill}: {ws.reason}
              </Text>
            ))}
          </>
        )}
      </Card>

      {achievements.length > 0 ? (
        <Card>
          <Text style={[styles.sectionTitle, { color: colors.text }]}>Unlocked Achievements</Text>
          {achievements.map((ua: Record<string, unknown>) => {
            const ach = ua.achievements as Record<string, unknown> | null;
            if (!ach) return null;
            return (
              <View key={String(ua.id)} style={styles.rowBetween}>
                <Text style={{ color: colors.text, fontWeight: '600' }}>{String(ach.title)}</Text>
                <Badge label={`+${String(ach.xp_reward)} XP`} tone="success" />
              </View>
            );
          })}
        </Card>
      ) : null}

      {placements.length > 0 ? (
        <Card>
          <Text style={[styles.sectionTitle, { color: colors.text }]}>Recent Assessments</Text>
          {placements.map((p: Record<string, unknown>) => (
            <View key={String(p.id)} style={styles.rowBetween}>
              <Text style={{ color: colors.textSecondary }}>
                Preliminary estimate: {String(p.estimated_level_code ?? p.verified_level_code ?? 'A1')}
              </Text>
              <Badge label={`${Math.round(Number(p.overall_score ?? 0))}%`} tone="success" />
            </View>
          ))}
        </Card>
      ) : (
        <EmptyState
          title="No placement assessments recorded"
          description="Complete lessons and practice over time to build evidence for your level estimate."
        />
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  title: { fontSize: 24, fontWeight: '800' },
  titleBlock: { gap: 3 },
  subtitle: { fontSize: 14 },
  sectionTitle: { fontSize: 16, fontWeight: '700' },
  cardHint: { fontSize: 12, marginTop: 3 },
  heroCard: { gap: 16 },
  heroRow: { flexDirection: 'row', alignItems: 'center', gap: 16 },
  heroCopy: { flex: 1, gap: 7 },
  heroTitle: { fontSize: 18, fontWeight: '800', lineHeight: 22 },
  heroText: { fontSize: 12, lineHeight: 17 },
  metricRow: { flexDirection: 'row', justifyContent: 'space-between', gap: 8 },
  metric: { flex: 1, alignItems: 'center', paddingVertical: 8, borderRadius: 12, backgroundColor: 'rgba(255,255,255,0.35)' },
  metricValue: { fontSize: 16, fontWeight: '800' },
  metricLabel: { fontSize: 10, marginTop: 2 },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
});
