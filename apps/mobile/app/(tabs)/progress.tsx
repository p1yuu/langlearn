import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useQuery } from '@tanstack/react-query';
import { Badge, Card, EmptyState, ErrorState, LoadingState, Screen } from '../../src/components/ui';
import { fetchProgressOverview } from '../../src/lib/api';
import { useTheme } from '../../src/theme/ThemeProvider';
import { SPACING } from '../../src/theme/tokens';

export default function ProgressScreen() {
  const { colors } = useTheme();
  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ['progress_overview'],
    queryFn: fetchProgressOverview,
  });

  if (isLoading) return <Screen><LoadingState message="Loading learning progress..." /></Screen>;
  if (error) return <Screen><ErrorState message={(error as Error).message} onRetry={refetch} /></Screen>;

  const streak = data?.streak;
  const weakAreas = data?.weakAreas ?? [];
  const vocabulary = data?.vocabulary ?? [];
  const placements = data?.recentPlacements ?? [];

  return (
    <Screen>
      <Text style={[styles.title, { color: colors.text }]}>Learning Progress</Text>

      <Card>
        <Text style={[styles.sectionTitle, { color: colors.text }]}>Activity Summary</Text>
        <View style={styles.rowBetween}>
          <Text style={{ color: colors.textSecondary }}>Current Streak</Text>
          <Text style={{ color: colors.text, fontWeight: '700' }}>{Number(streak?.current_streak ?? 0)} days</Text>
        </View>
        <View style={styles.rowBetween}>
          <Text style={{ color: colors.textSecondary }}>Longest Streak</Text>
          <Text style={{ color: colors.text, fontWeight: '700' }}>{Number(streak?.longest_streak ?? 0)} days</Text>
        </View>
        <View style={styles.rowBetween}>
          <Text style={{ color: colors.textSecondary }}>Total XP</Text>
          <Text style={{ color: colors.primary, fontWeight: '800' }}>{Number(streak?.total_xp ?? 0)} XP</Text>
        </View>
        <View style={styles.rowBetween}>
          <Text style={{ color: colors.textSecondary }}>Lessons Completed</Text>
          <Text style={{ color: colors.text, fontWeight: '700' }}>{data?.completedLessonsCount ?? 0}</Text>
        </View>
      </Card>

      <Card>
        <Text style={[styles.sectionTitle, { color: colors.text }]}>Adaptive Focus Areas</Text>
        {weakAreas.length === 0 ? (
          <Text style={{ color: colors.textMuted, fontSize: 13 }}>
            No unresolved weak areas yet. Keep completing exercises!
          </Text>
        ) : (
          weakAreas.map((w: Record<string, unknown>) => (
            <View key={String(w.id)} style={styles.rowBetween}>
              <Text style={{ color: colors.textSecondary }}>{String(w.topic_label)}</Text>
              <Badge label={`${String(w.mistake_count)}x review`} tone="warning" />
            </View>
          ))
        )}
      </Card>

      <Card>
        <Text style={[styles.sectionTitle, { color: colors.text }]}>Saved Vocabulary ({vocabulary.length})</Text>
        {vocabulary.length === 0 ? (
          <Text style={{ color: colors.textMuted, fontSize: 13 }}>
            Vocabulary from your lessons will appear here for spaced repetition.
          </Text>
        ) : (
          vocabulary.map((uv: Record<string, unknown>) => {
            const v = uv.vocabulary as Record<string, unknown> | null;
            if (!v) return null;
            return (
              <View key={String(uv.id)} style={{ gap: 2, paddingVertical: 4 }}>
                <Text style={{ color: colors.text, fontWeight: '700' }}>
                  {String(v.term)} — {String(v.translation_en)}
                </Text>
                <Text style={{ color: colors.textMuted, fontSize: 12 }}>{String(v.example_sentence)}</Text>
              </View>
            );
          })
        )}
      </Card>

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
