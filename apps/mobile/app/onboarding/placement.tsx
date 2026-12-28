import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import type { PlacementAssessmentResult } from '@langlearn/shared';
import {
  Badge,
  Button,
  Card,
  EmptyState,
  ErrorState,
  Input,
  LoadingState,
  ProgressBar,
  Screen,
} from '../../src/components/ui';
import {
  fetchPlacementQuestions,
  generatePersonalizedCurriculum,
  markOnboardingCompleted,
  submitPlacementAssessment,
} from '../../src/lib/api';
import { useAppStore } from '../../src/store/appStore';
import { useTheme } from '../../src/theme/ThemeProvider';
import { RADII, SPACING } from '../../src/theme/tokens';
import { LangoMascot } from '../../src/components/illustrations';

export default function PlacementAssessmentScreen() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { colors } = useTheme();
  const { activeLanguageCode, selectedGoalSlug, dailyGoalMinutes, estimatedLevel, learningField } = useAppStore();

  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [generatingPlan, setGeneratingPlan] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [result, setResult] = useState<PlacementAssessmentResult | null>(null);

  const { data: questions, isLoading, error, refetch } = useQuery({
    queryKey: ['placement_questions', activeLanguageCode],
    queryFn: () => fetchPlacementQuestions(activeLanguageCode),
  });

  const handleSubmit = async () => {
    if (!questions?.length) return;
    setSubmitting(true);
    setSubmitError(null);
    try {
      const payload = questions.map((q: Record<string, unknown>) => ({
        questionId: String(q.id),
        userResponse: answers[String(q.id)]?.trim() || 'No answer',
      }));
      const res = await submitPlacementAssessment({
        languageCode: activeLanguageCode,
        answers: payload,
      });
      setResult(res.assessment);
      await queryClient.invalidateQueries({ queryKey: ['profile_bundle'] });
    } catch (e) {
      setSubmitError((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleCreatePlan = async () => {
    setGeneratingPlan(true);
    setSubmitError(null);
    try {
      await generatePersonalizedCurriculum({
        languageCode: activeLanguageCode,
        goalSlug: selectedGoalSlug,
        currentLevel: result?.estimatedLevel ?? estimatedLevel,
        dailyMinutes: result?.recommendedDailyMinutes ?? dailyGoalMinutes,
        learningField,
      });
      await markOnboardingCompleted();
      await queryClient.invalidateQueries({ queryKey: ['curriculum'] });
      await queryClient.invalidateQueries({ queryKey: ['profile_bundle'] });
      router.replace('/(tabs)/home');
    } catch (e) {
      setSubmitError((e as Error).message);
    } finally {
      setGeneratingPlan(false);
    }
  };

  if (isLoading) return <Screen><LoadingState message="Preparing A1–C2 placement assessment..." /></Screen>;
  if (error) return <Screen><ErrorState message={(error as Error).message} onRetry={refetch} /></Screen>;
  if (!questions?.length) {
    return (
      <Screen>
        <EmptyState
          title="No placement questions available"
          description="You can still generate a personalized plan from your estimated level."
          actionTitle="Generate My Plan"
          onAction={handleCreatePlan}
        />
      </Screen>
    );
  }

  if (result) {
    return (
      <Screen>
        <View style={[styles.resultHero, { backgroundColor: colors.primarySoft }]}><LangoMascot mood="celebrate" size={94} /><View style={{ flex: 1, gap: 4 }}><Text style={[styles.eyebrow, { color: colors.primary }]}>A NEW WORLD AWAITS</Text><Text style={[styles.title, { color: colors.text }]}>Assessment complete</Text></View></View>
        <Badge label="Assessment Complete" tone="success" />
        <Text style={[styles.title, { color: colors.text }]}> 
          Preliminary level estimate: {result.estimatedLevel}
        </Text>
        <Text style={{ color: colors.textSecondary, fontSize: 14 }}>
          Self-estimated: {estimatedLevel} • Raw assessment score: {result.overallScore}%
        </Text>

        <Card>
          <Text style={[styles.sectionTitle, { color: colors.text }]}>Skill Breakdown</Text>
          {Object.entries(result.skillScores).map(([skill, score]) => (
            <View key={skill} style={{ gap: 4 }}>
              <View style={styles.rowBetween}>
                <Text style={{ color: colors.textSecondary, textTransform: 'capitalize', fontWeight: '600' }}>
                  {skill}
                </Text>
                <Text style={{ color: colors.text, fontWeight: '700' }}>{score}%</Text>
              </View>
              <ProgressBar value={score} />
            </View>
          ))}
        </Card>

        <Text style={{ color: colors.textSecondary, fontSize: 13 }}>
          This is an early estimate from a short assessment, not a formal CEFR certification. Continue learning so your level can be refined with more evidence.
        </Text>

        <Card>
          <Text style={[styles.sectionTitle, { color: colors.text }]}>Summary</Text>
          <Text style={{ color: colors.textSecondary, lineHeight: 20 }}>{result.summary}</Text>
          <Text style={{ color: colors.success, fontWeight: '600', marginTop: 4 }}>
            Strengths: {result.strengths.join(', ')}
          </Text>
          <Text style={{ color: colors.warning, fontWeight: '600' }}>
            Focus Areas: {result.weaknesses.join(', ')}
          </Text>
        </Card>

        {submitError ? <Text style={{ color: colors.danger }}>{submitError}</Text> : null}

        <Button
          title="Build Personalized Learning Plan"
          loading={generatingPlan}
          onPress={handleCreatePlan}
        />
      </Screen>
    );
  }

  const answeredCount = questions.filter((q: Record<string, unknown>) => Boolean(answers[String(q.id)]?.trim())).length;

  return (
    <Screen>
      <View style={[styles.assessmentHero, { backgroundColor: colors.primarySoft }]}><View style={{ flex: 1, gap: 4 }}><Text style={[styles.eyebrow, { color: colors.primary }]}>STEP 3 OF 3</Text><Text style={[styles.title, { color: colors.text }]}>Find your starting point</Text><Text style={{ color: colors.textSecondary }}>A few playful questions help Lango choose your first trail.</Text></View><LangoMascot mood="teach" size={82} /></View>
      <View style={styles.rowBetween}>
        <View><Text style={[styles.sectionTitle, { color: colors.text }]}>Placement Test</Text><Text style={{ color: colors.textMuted, fontSize: 12 }}>One step at a time</Text></View>
        <Badge label={`${answeredCount}/${questions.length} answered`} />
      </View>
      <ProgressBar value={(answeredCount / questions.length) * 100} />

      {questions.map((q: Record<string, unknown>, idx: number) => {
        const qId = String(q.id);
        const qType = String(q.question_type);
        const options = Array.isArray(q.options_json) ? (q.options_json as string[]) : [];
        const currentVal = answers[qId] ?? '';

        return (
          <Card key={qId}>
            <View style={styles.rowBetween}>
              <Badge label={`${String(q.level_code)} • ${String(q.skill_area)}`} tone="neutral" />
              <Text style={{ color: colors.textMuted, fontSize: 12 }}>Q{idx + 1}</Text>
            </View>
            {q.passage ? (
              <View style={[styles.passageBox, { backgroundColor: colors.surfaceElevated }]}>
                <Text style={{ color: colors.textSecondary, fontSize: 13, lineHeight: 19 }}>
                  {String(q.passage)}
                </Text>
              </View>
            ) : null}
            <Text style={[styles.prompt, { color: colors.text }]}>{String(q.prompt)}</Text>

            {qType === 'multiple_choice' && options.length > 0 ? (
              <View style={{ gap: SPACING.xs }}>
                {options.map((opt) => {
                  const selected = currentVal === opt;
                  return (
                    <Pressable
                      key={opt}
                      accessibilityRole="button"
                      accessibilityLabel={`Answer: ${opt}`}
                      accessibilityState={{ selected }}
                      onPress={() => setAnswers((prev) => ({ ...prev, [qId]: opt }))}
                      style={[
                        styles.optionBtn,
                        {
                          backgroundColor: selected ? colors.primarySoft : colors.surfaceElevated,
                          borderColor: selected ? colors.primary : colors.border,
                        },
                      ]}
                    >
                      <Text style={{ color: colors.text, fontWeight: selected ? '700' : '500' }}>{opt}</Text>
                    </Pressable>
                  );
                })}
              </View>
            ) : (
              <Input
                placeholder={qType === 'short_written' ? 'Write 2-3 sentences...' : 'Type your answer...'}
                multiline={qType === 'short_written'}
                value={currentVal}
                onChangeText={(txt) => setAnswers((prev) => ({ ...prev, [qId]: txt }))}
              />
            )}
          </Card>
        );
      })}

      {submitError ? <Text style={{ color: colors.danger }}>{submitError}</Text> : null}

      <Button title="Submit Assessment" loading={submitting} onPress={handleSubmit} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  assessmentHero: { borderRadius: RADII.lg, padding: SPACING.md, flexDirection: 'row', alignItems: 'center' },
  resultHero: { borderRadius: RADII.lg, padding: SPACING.md, flexDirection: 'row', alignItems: 'center', gap: SPACING.sm },
  eyebrow: { fontSize: 11, fontWeight: '900', letterSpacing: 1 },
  title: { fontSize: 22, fontWeight: '900' },
  sectionTitle: { fontSize: 16, fontWeight: '700' },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  passageBox: { padding: SPACING.md, borderRadius: RADII.md },
  prompt: { fontSize: 15, fontWeight: '600', lineHeight: 22 },
  optionBtn: {
    padding: SPACING.md,
    borderRadius: RADII.md,
    borderWidth: 1,
  },
});
