import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import type { WritingEvaluation, WritingTaskType } from '@langlearn/shared';
import { Badge, Button, Card, Input, ProgressBar, Screen } from '../../src/components/ui';
import { submitWritingEvaluation } from '../../src/lib/api';
import { useAppStore } from '../../src/store/appStore';
import { useTheme } from '../../src/theme/ThemeProvider';
import { RADII, SPACING } from '../../src/theme/tokens';

const TASK_TYPES: { id: WritingTaskType; label: string; prompt: string }[] = [
  { id: 'short_message', label: 'Message', prompt: 'Write a short polite message rescheduling a meeting for tomorrow afternoon.' },
  { id: 'email', label: 'Email', prompt: 'Write a short professional email summarizing your weekly project progress.' },
  { id: 'paragraph', label: 'Paragraph', prompt: 'Describe a skill you are currently learning and why it matters to you.' },
  { id: 'opinion', label: 'Opinion', prompt: 'Should remote work remain standard for knowledge workers? Give two reasons.' },
  { id: 'academic', label: 'Academic', prompt: 'Analyze one advantage and one limitation of automated language assessment.' },
];

export default function WritingStudioScreen() {
  const { colors } = useTheme();
  const activeLanguageCode = useAppStore((s) => s.activeLanguageCode);

  const [selectedTask, setSelectedTask] = useState(TASK_TYPES[2]);
  const [text, setText] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [evaluation, setEvaluation] = useState<WritingEvaluation | null>(null);

  const handleSubmit = async () => {
    if (text.trim().length < 5) return;
    setSubmitting(true);
    setErrorMsg(null);
    try {
      const res = await submitWritingEvaluation({
        languageCode: activeLanguageCode,
        taskType: selectedTask.id,
        prompt: selectedTask.prompt,
        submissionText: text.trim(),
      });
      setEvaluation(res.evaluation);
    } catch (e) {
      setErrorMsg((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Screen>
      <Text style={[styles.title, { color: colors.text }]}>Writing Intelligence</Text>
      <Text style={{ color: colors.textSecondary, fontSize: 13 }}>
        Receive structured grammar, vocabulary, coherence, and CEFR-level writing feedback.
      </Text>

      <View style={styles.pillRow}>
        {TASK_TYPES.map((t) => {
          const active = selectedTask.id === t.id;
          return (
            <Pressable
              key={t.id}
              onPress={() => {
                setSelectedTask(t);
                setEvaluation(null);
              }}
              style={[
                styles.pill,
                {
                  backgroundColor: active ? colors.primary : colors.surfaceElevated,
                  borderColor: active ? colors.primary : colors.border,
                },
              ]}
            >
              <Text style={{ color: active ? colors.primaryText : colors.text, fontWeight: '600', fontSize: 12 }}>
                {t.label}
              </Text>
            </Pressable>
          );
        })}
      </View>

      <Card>
        <Badge label={`Task: ${selectedTask.label}`} />
        <Text style={{ color: colors.text, fontWeight: '600', lineHeight: 20 }}>{selectedTask.prompt}</Text>
        <Input
          label="Your Writing"
          placeholder="Write your response here..."
          multiline
          numberOfLines={5}
          value={text}
          onChangeText={setText}
        />
        {errorMsg ? <Text style={{ color: colors.danger }}>{errorMsg}</Text> : null}
        <Button
          title="Evaluate Writing"
          loading={submitting}
          disabled={text.trim().length < 5}
          onPress={handleSubmit}
        />
      </Card>

      {evaluation ? (
        <Card>
          <View style={styles.rowBetween}>
            <Badge label={`Estimated Writing CEFR: ${evaluation.estimatedCefr}`} tone="success" />
            <Text style={{ color: colors.text, fontWeight: '800' }}>{evaluation.scores.overall}%</Text>
          </View>
          <Text style={{ color: colors.textMuted, fontSize: 11 }}>
            Automated estimate — not an official CEFR certification.
          </Text>

          {(['grammar', 'vocabulary', 'coherence', 'taskCompletion'] as const).map((k) => (
            <View key={k} style={{ gap: 3 }}>
              <View style={styles.rowBetween}>
                <Text style={{ color: colors.textSecondary, fontSize: 12, textTransform: 'capitalize' }}>{k}</Text>
                <Text style={{ color: colors.text, fontSize: 12, fontWeight: '700' }}>{evaluation.scores[k]}%</Text>
              </View>
              <ProgressBar value={evaluation.scores[k]} />
            </View>
          ))}

          <Text style={[styles.subhead, { color: colors.text }]}>Corrected Version</Text>
          <Text style={{ color: colors.success, lineHeight: 20 }}>{evaluation.correctedVersion}</Text>

          {evaluation.errors.length > 0 ? (
            <>
              <Text style={[styles.subhead, { color: colors.text }]}>Identified Errors</Text>
              {evaluation.errors.map((err, i) => (
                <Text key={i} style={{ color: colors.textSecondary, fontSize: 13 }}>
                  • &ldquo;{err.originalFragment}&rdquo; → &ldquo;{err.correction}&rdquo;: {err.explanation}
                </Text>
              ))}
            </>
          ) : null}

          <Text style={[styles.subhead, { color: colors.text }]}>Recommended Follow-Up</Text>
          <Text style={{ color: colors.textSecondary, fontSize: 13 }}>{evaluation.followUpExercise.prompt}</Text>
        </Card>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  title: { fontSize: 22, fontWeight: '800' },
  pillRow: { flexDirection: 'row', flexWrap: 'wrap', gap: SPACING.xs },
  pill: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: RADII.full, borderWidth: 1 },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  subhead: { fontSize: 15, fontWeight: '700', marginTop: 6 },
});
