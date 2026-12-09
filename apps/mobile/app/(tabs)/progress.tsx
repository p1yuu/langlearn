import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useQuery } from '@tanstack/react-query';
import { calculateProgressIntelligence, type SkillMasteryState } from '@langlearn/shared';
import { Badge, Card, EmptyState, ErrorState, LoadingState, ProgressBar, Screen } from '../../src/components/ui';
import { fetchProgressOverview } from '../../src/lib/api';
import { useTheme } from '../../src/theme/ThemeProvider';

export default function ProgressScreen() {
  const { colors } = useTheme();
  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ['progress_overview'],
    queryFn: fetchProgressOverview,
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

  return (
    <Screen>
      <Text style={[styles.title, { color: colors.text }]}>Learning Intelligence</Text>

      <Card>
        <View style={styles.rowBetween}>
          <Text style={[styles.sectionTitle, { color: colors.text }]}>Proficiency Overview</Text>
          <Badge label={`Est. ${intel.estimatedCefr} (${intel.overallProficiencyScore}%)`} />
        </View>
        <View style={styles.rowBetween}>
          <Text style={{ color: colors.textSecondary }}>Grammar Mastery</Text>
          <Text style={{ color: colors.text, fontWeight: '700' }}>{intel.grammarMastery}%</Text>
        </View>
        <View style={styles.rowBetween}>
          <Text style={{ color: colors.textSecondary }}>Vocabulary Retention</Text>
          <Text style={{ color: colors.text, fontWeight: '700' }}>{intel.vocabularyRetentionRate}%</Text>
        </View>
        <View style={styles.rowBetween}>
          <Text style={{ color: colors.textSecondary }}>Current Streak / Total XP</Text>
          <Text style={{ color: colors.primary, fontWeight: '800' }}>
            {Number(streak?.current_streak ?? 0)}d • {Number(streak?.total_xp ?? 0)} XP
          </Text>
        </View>
        <View style={styles.rowBetween}>
          <Text style={{ color: colors.textSecondary }}>Lessons Completed</Text>
          <Text style={{ color: colors.text, fontWeight: '700' }}>{data?.completedLessonsCount ?? 0}</Text>
        </View>
      </Card>

      <Card>
        <Text style={[styles.sectionTitle, { color: colors.text }]}>Skill Mastery Breakdown</Text>
        {mappedSkills.length === 0 ? (
          <Text style={{ color: colors.textMuted, fontSize: 13 }}>
            Complete exercises, writing, or speaking tasks to build your skill profile.
          </Text>
        ) : (
          mappedSkills.map((s) => (
            <View key={s.skillArea} style={{ gap: 4 }}>
              <View style={styles.rowBetween}>
                <Text style={{ color: colors.textSecondary, textTransform: 'capitalize', fontWeight: '600' }}>
                  {s.skillArea} (Lvl {s.difficultyLevel}/5 • {s.attemptsCount} attempts)
                </Text>
                <Text style={{ color: colors.text, fontWeight: '700' }}>{Math.round(s.masteryScore)}%</Text>
              </View>
              <ProgressBar value={s.masteryScore} />
            </View>
          ))
        )}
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
                Verified: {String(p.verified_level_code ?? p.estimated_level_code ?? 'A1')}
              </Text>
              <Badge label={`${Math.round(Number(p.overall_score ?? 0))}%`} tone="success" />
            </View>
          ))}
        </Card>
      ) : (
        <EmptyState
          title="No placement assessments recorded"
          description="Complete an A1–C2 placement test to track verified proficiency."
        />
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  title: { fontSize: 24, fontWeight: '800' },
  sectionTitle: { fontSize: 16, fontWeight: '700' },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
});
