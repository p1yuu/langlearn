import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import * as Speech from 'expo-speech';
import type { AnswerEvaluation } from '@langlearn/shared';
import {
  Badge,
  Button,
  Card,
  ErrorState,
  Input,
  LoadingState,
  ProgressBar,
  Screen,
} from '../../src/components/ui';
import {
  completeLesson,
  evaluateExerciseAnswer,
  loadOrGenerateLesson,
} from '../../src/lib/api';
import { useAppStore } from '../../src/store/appStore';
import { useTheme } from '../../src/theme/ThemeProvider';
import { RADII, SPACING } from '../../src/theme/tokens';

const SPEECH_LOCALE_MAP: Record<string, string> = {
  en: 'en-US',
  de: 'de-DE',
  es: 'es-ES',
  fr: 'fr-FR',
  tr: 'tr-TR',
};

export default function LessonScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const queryClient = useQueryClient();
  const { colors } = useTheme();
  const activeLanguageCode = useAppStore((s) => s.activeLanguageCode);

  const [exerciseIdx, setExerciseIdx] = useState(0);
  const [userAnswer, setUserAnswer] = useState('');
  const [evaluating, setEvaluating] = useState(false);
  const [evaluation, setEvaluation] = useState<AnswerEvaluation | null>(null);
  const [scores, setScores] = useState<number[]>([]);
  const [completing, setCompleting] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [completedResult, setCompletedResult] = useState<{ xp: number; streak: number; score: number; passed: boolean } | null>(null);

  const lessonQuery = useQuery({
    queryKey: ['lesson', id],
    queryFn: () => loadOrGenerateLesson(String(id)),
    enabled: Boolean(id),
  });

  if (lessonQuery.isLoading) {
    return <Screen><LoadingState message="Preparing your AI-tailored lesson..." /></Screen>;
  }
  if (lessonQuery.error || !lessonQuery.data) {
    return (
      <Screen>
        <ErrorState
          message={(lessonQuery.error as Error)?.message ?? 'Unable to load lesson.'}
          onRetry={lessonQuery.refetch}
        />
      </Screen>
    );
  }

  const { lesson, contents, exercises } = lessonQuery.data;
  const currentExercise = exercises[exerciseIdx] as Record<string, unknown> | undefined;

  const speakText = (text: string) => {
    Speech.stop();
    Speech.speak(text, { language: SPEECH_LOCALE_MAP[activeLanguageCode] ?? 'en-US', rate: 0.92 });
  };

  const handleCheckAnswer = async () => {
    if (!currentExercise || !userAnswer.trim()) return;
    setEvaluating(true);
    setActionError(null);
    try {
      const res = await evaluateExerciseAnswer(String(currentExercise.id), userAnswer.trim());
      setEvaluation(res.evaluation);
      setScores((prev) => [...prev, res.evaluation.score]);
    } catch (e) {
      setActionError((e as Error).message);
    } finally {
      setEvaluating(false);
    }
  };

  const handleNext = async () => {
    setActionError(null);
    if (exerciseIdx + 1 < exercises.length) {
      setExerciseIdx((i) => i + 1);
      setUserAnswer('');
      setEvaluation(null);
      return;
    }

    // Complete lesson
    setCompleting(true);
    try {
      const avgScore = scores.length
        ? Math.round(scores.reduce((a, b) => a + b, 0) / scores.length)
        : 80;
      const xpEarned = Math.max(15, Math.round(avgScore * 0.4));
      const res = await completeLesson(String(lesson.id), avgScore, xpEarned);
      const row = Array.isArray(res) ? res[0] : res;
      const minPass = Number(lesson.min_pass_score ?? 70);
      setCompletedResult({
        xp: xpEarned,
        streak: Number(row?.new_streak ?? 1),
        score: avgScore,
        passed: avgScore >= minPass,
      });
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['curriculum'] }),
        queryClient.invalidateQueries({ queryKey: ['profile_bundle'] }),
        queryClient.invalidateQueries({ queryKey: ['progress_overview'] }),
      ]);
    } catch (e) {
      setActionError((e as Error).message);
    } finally {
      setCompleting(false);
    }
  };

  if (completedResult) {
    return (
      <Screen>
        <Badge
          label={completedResult.passed ? 'Mastery Gate Passed' : 'Review Recommended'}
          tone={completedResult.passed ? 'success' : 'warning'}
        />
        <Text style={[styles.title, { color: colors.text }]}>{String(lesson.title)}</Text>
        <Card>
          <Text style={{ color: colors.text, fontSize: 18, fontWeight: '700' }}>
            Score: {completedResult.score}% • +{completedResult.xp} XP
          </Text>
          <Text style={{ color: colors.textSecondary, fontSize: 14 }}>
            Current streak: {completedResult.streak} day(s)
          </Text>
          <Text style={{ color: completedResult.passed ? colors.success : colors.warning, fontSize: 13 }}>
            {completedResult.passed
              ? 'Next dependent lesson unlocked.'
              : 'Score at least 70% to unlock the next dependent lesson.'}
          </Text>
        </Card>
        <Button title="Back to Learning Plan" onPress={() => router.replace('/(tabs)/learn')} />
      </Screen>
    );
  }

  const options = Array.isArray(currentExercise?.exercise_options)
    ? (currentExercise?.exercise_options as Record<string, unknown>[])
    : [];

  return (
    <Screen>
      <View style={styles.rowBetween}>
        <Badge label={`${String(lesson.level_code)} • ${String(lesson.lesson_type)}`} />
        <Text style={{ color: colors.textMuted, fontSize: 12 }}>
          Exercise {Math.min(exerciseIdx + 1, Math.max(1, exercises.length))} / {exercises.length}
        </Text>
      </View>

      <Text style={[styles.title, { color: colors.text }]}>{String(lesson.title)}</Text>
      <ProgressBar value={exercises.length ? ((exerciseIdx + (evaluation ? 1 : 0)) / exercises.length) * 100 : 0} />

      {exerciseIdx === 0 && contents.length > 0 ? (
        <View style={{ gap: SPACING.sm }}>
          {contents.map((c: Record<string, unknown>) => (
            <Card key={String(c.id)}>
              <View style={styles.rowBetween}>
                <Badge label={String(c.content_type).replace('_', ' ')} tone="neutral" />
                <Pressable onPress={() => speakText(String(c.body))} accessibilityLabel="Listen to audio">
                  <Text style={{ color: colors.primary, fontWeight: '700', fontSize: 13 }}>Listen</Text>
                </Pressable>
              </View>
              <Text style={{ color: colors.text, fontWeight: '700', fontSize: 15 }}>{String(c.title)}</Text>
              <Text style={{ color: colors.textSecondary, lineHeight: 21 }}>{String(c.body)}</Text>
              {c.translation ? (
                <Text style={{ color: colors.textMuted, fontSize: 13, fontStyle: 'italic' }}>
                  {String(c.translation)}
                </Text>
              ) : null}
            </Card>
          ))}
        </View>
      ) : null}

      {currentExercise ? (
        <Card>
          <View style={styles.rowBetween}>
            <Badge label={`${String(currentExercise.skill_area)} • ${String(currentExercise.exercise_type).replace('_', ' ')}`} />
            <Pressable onPress={() => speakText(String(currentExercise.prompt))}>
              <Text style={{ color: colors.primary, fontWeight: '700', fontSize: 13 }}>Speak Prompt</Text>
            </Pressable>
          </View>

          <Text style={{ color: colors.textMuted, fontSize: 12 }}>{String(currentExercise.instruction)}</Text>
          <Text style={[styles.prompt, { color: colors.text }]}>{String(currentExercise.prompt)}</Text>

          {options.length > 0 ? (
            <View style={{ gap: SPACING.xs }}>
              {options.map((opt) => {
                const text = String(opt.option_text);
                const selected = userAnswer === text;
                return (
                  <Pressable
                    key={String(opt.id)}
                    disabled={Boolean(evaluation)}
                    onPress={() => setUserAnswer(text)}
                    style={[
                      styles.optionBtn,
                      {
                        backgroundColor: selected ? colors.primarySoft : colors.surfaceElevated,
                        borderColor: selected ? colors.primary : colors.border,
                      },
                    ]}
                  >
                    <Text style={{ color: colors.text, fontWeight: selected ? '700' : '500' }}>{text}</Text>
                  </Pressable>
                );
              })}
            </View>
          ) : (
            <Input
              placeholder="Write your answer..."
              multiline={String(currentExercise.exercise_type).includes('prompt')}
              editable={!evaluation}
              value={userAnswer}
              onChangeText={setUserAnswer}
            />
          )}

          {evaluation ? (
            <View
              style={[
                styles.feedbackBox,
                {
                  backgroundColor: evaluation.isCorrect ? colors.successSoft : colors.warningSoft,
                  borderColor: evaluation.isCorrect ? colors.success : colors.warning,
                },
              ]}
            >
              <View style={styles.rowBetween}>
                <Text style={{ color: colors.text, fontWeight: '800' }}>
                  {evaluation.isCorrect ? 'Correct!' : 'Needs Review'} ({evaluation.score}%)
                </Text>
                <Badge
                  label={`Severity: ${evaluation.errorSeverity}`}
                  tone={evaluation.errorSeverity === 'none' ? 'success' : evaluation.errorSeverity === 'minor' ? 'warning' : 'danger'}
                />
              </View>
              <Text style={{ color: colors.text, fontSize: 13 }}>{evaluation.explanation}</Text>
              {!evaluation.isCorrect ? (
                <Text style={{ color: colors.textSecondary, fontSize: 13, fontWeight: '600' }}>
                  Suggested answer: {evaluation.correctedAnswer}
                </Text>
              ) : null}
              <Text style={{ color: colors.textMuted, fontSize: 12 }}>{evaluation.encouragement}</Text>
            </View>
          ) : null}

          {actionError ? (
            <Text accessibilityRole="alert" style={{ color: colors.danger, fontSize: 13 }}>
              {actionError}
            </Text>
          ) : null}

          {!evaluation ? (
            <Button
              title="Check Answer"
              loading={evaluating}
              disabled={!userAnswer.trim()}
              onPress={handleCheckAnswer}
            />
          ) : (
            <Button
              title={exerciseIdx + 1 < exercises.length ? 'Next Exercise' : 'Complete Lesson'}
              loading={completing}
              onPress={handleNext}
            />
          )}
        </Card>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  title: { fontSize: 22, fontWeight: '800' },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  prompt: { fontSize: 16, fontWeight: '700', lineHeight: 23 },
  optionBtn: {
    padding: SPACING.md,
    borderRadius: RADII.md,
    borderWidth: 1,
  },
  feedbackBox: {
    padding: SPACING.md,
    borderRadius: RADII.md,
    borderWidth: 1,
    gap: 6,
  },
});
