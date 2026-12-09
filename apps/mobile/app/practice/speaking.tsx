import React, { useState } from 'react';
import { Platform, StyleSheet, Text, View } from 'react-native';
import * as Speech from 'expo-speech';
import type { SpeakingEvaluation } from '@langlearn/shared';
import { Badge, Button, Card, Input, ProgressBar, Screen } from '../../src/components/ui';
import { submitSpeakingEvaluation } from '../../src/lib/api';
import { useAppStore } from '../../src/store/appStore';
import { useTheme } from '../../src/theme/ThemeProvider';

const SAMPLE_PROMPT = 'Describe your typical weekday morning and one goal you have for this week.';

export default function SpeakingPracticeScreen() {
  const { colors } = useTheme();
  const activeLanguageCode = useAppStore((s) => s.activeLanguageCode);

  const [recording, setRecording] = useState(false);
  const [transcriptHint, setTranscriptHint] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [evaluation, setEvaluation] = useState<SpeakingEvaluation | null>(null);

  const handleEvaluate = async () => {
    setSubmitting(true);
    setErrorMsg(null);
    try {
      const res = await submitSpeakingEvaluation({
        languageCode: activeLanguageCode,
        prompt: SAMPLE_PROMPT,
        transcriptHint: transcriptHint.trim() || undefined,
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
      <Text style={[styles.title, { color: colors.text }]}>Speaking Practice</Text>
      <Text style={{ color: colors.textSecondary, fontSize: 13 }}>
        Practice spoken fluency, grammar, and vocabulary with STT abstraction.
      </Text>

      <Card>
        <View style={styles.rowBetween}>
          <Badge label={`Target: ${activeLanguageCode.toUpperCase()}`} />
          <Button title="Listen Prompt" variant="outline" onPress={() => Speech.speak(SAMPLE_PROMPT)} />
        </View>
        <Text style={{ color: colors.text, fontWeight: '700', lineHeight: 22 }}>{SAMPLE_PROMPT}</Text>

        <Button
          title={recording ? 'Stop Recording (Simulated Capture)' : 'Start Microphone Capture'}
          variant={recording ? 'danger' : 'secondary'}
          onPress={() => {
            if (recording) {
              setRecording(false);
              if (!transcriptHint.trim()) {
                setTranscriptHint('Every morning I wake up early and study English for twenty minutes.');
              }
            } else {
              setRecording(true);
            }
          }}
        />
        <Text style={{ color: colors.textMuted, fontSize: 11 }}>
          Platform: {Platform.OS}. When external STT credentials are not configured, local mock STT transcription is used.
        </Text>

        <Input
          label="Spoken Transcript (or type to test STT fallback)"
          placeholder="Your spoken response..."
          multiline
          value={transcriptHint}
          onChangeText={setTranscriptHint}
        />

        {errorMsg ? <Text style={{ color: colors.danger }}>{errorMsg}</Text> : null}

        <Button title="Analyze Speaking" loading={submitting} onPress={handleEvaluate} />
      </Card>

      {evaluation ? (
        <Card>
          <View style={styles.rowBetween}>
            <Badge label={`STT: ${evaluation.sttProvider}`} tone="neutral" />
            <Badge label={`Confidence: ${Math.round(evaluation.transcriptionConfidence * 100)}%`} />
          </View>
          <Text style={{ color: colors.textSecondary, fontSize: 13 }}>
            Transcript: &ldquo;{evaluation.transcript}&rdquo;
          </Text>

          {(['fluency', 'grammar', 'vocabulary'] as const).map((k) => (
            <View key={k} style={{ gap: 3 }}>
              <View style={styles.rowBetween}>
                <Text style={{ color: colors.textSecondary, fontSize: 12, textTransform: 'capitalize' }}>{k}</Text>
                <Text style={{ color: colors.text, fontSize: 12, fontWeight: '700' }}>{evaluation.scores[k]}%</Text>
              </View>
              <ProgressBar value={evaluation.scores[k]} />
            </View>
          ))}

          <Text style={{ color: colors.success, fontWeight: '600', fontSize: 13 }}>
            Suggested sentence: {evaluation.correctedSentence}
          </Text>
          <Text style={{ color: colors.textSecondary, fontSize: 13 }}>{evaluation.contextualFeedback}</Text>
          <Text style={{ color: colors.textMuted, fontSize: 11 }}>{evaluation.pronunciationFeedback}</Text>
        </Card>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  title: { fontSize: 22, fontWeight: '800' },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
});
