import React, { useState } from 'react';
import { Platform, StyleSheet, Text, View } from 'react-native';
import * as Speech from 'expo-speech';
import { RecordingPresets, requestRecordingPermissionsAsync, setAudioModeAsync, useAudioRecorder, useAudioRecorderState } from 'expo-audio';
import type { SpeakingEvaluation } from '@langlearn/shared';
import { Badge, Button, Card, Input, ProgressBar, Screen } from '../../src/components/ui';
import { submitSpeakingEvaluation } from '../../src/lib/api';
import { useAppStore } from '../../src/store/appStore';
import { useTheme } from '../../src/theme/ThemeProvider';
import { EducationalIllustrationArt, LangoMascot } from '../../src/components/illustrations';

const SAMPLE_PROMPT = 'Describe your typical weekday morning and one goal you have for this week.';

export default function SpeakingPracticeScreen() {
  const { colors } = useTheme();
  const activeLanguageCode = useAppStore((s) => s.activeLanguageCode);

  const recorder = useAudioRecorder(RecordingPresets.LOW_QUALITY);
  const recorderState = useAudioRecorderState(recorder, 250);
  const [recording, setRecording] = useState(false);
  const [transcriptHint, setTranscriptHint] = useState('');
  const [recordingUri, setRecordingUri] = useState<string | null>(null);
  const [recordingDuration, setRecordingDuration] = useState(0);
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
      <View style={[styles.hero, { backgroundColor: colors.primarySoft }]}><View style={{ flex: 1, gap: 4 }}><Text style={[styles.eyebrow, { color: colors.primary }]}>SPEAKING STUDIO</Text><Text style={[styles.title, { color: colors.text }]}>Find your voice</Text><Text style={{ color: colors.textSecondary, fontSize: 13 }}>Say it out loud. Lango will help you shape it.</Text></View><LangoMascot mood="encourage" size={78} /></View>
      <View style={styles.scene}><EducationalIllustrationArt variant="speaking" size={86} /><Text style={{ flex: 1, color: colors.textSecondary, lineHeight: 19 }}>Listen, speak, and get a gentle coaching note after every try.</Text></View>

      <Card>
        <View style={styles.rowBetween}>
          <Badge label={`Target: ${activeLanguageCode.toUpperCase()}`} />
          <Button title="Listen Prompt" variant="outline" onPress={() => Speech.speak(SAMPLE_PROMPT)} />
        </View>
        <Text style={{ color: colors.text, fontWeight: '700', lineHeight: 22 }}>{SAMPLE_PROMPT}</Text>

        <Button
          title={recording ? 'Stop recording' : 'Record your response'}
          variant={recording ? 'danger' : 'secondary'}
          onPress={async () => {
            setErrorMsg(null);
            try {
              if (recording) {
                const durationSeconds = Math.max(1, Math.round(recorderState.durationMillis / 1000));
                await recorder.stop();
                setRecording(false);
                setRecordingUri(recorder.uri);
                setRecordingDuration(durationSeconds);
                return;
              }

              const permission = await requestRecordingPermissionsAsync();
              if (!permission.granted) {
                setErrorMsg('Microphone permission is required for speaking practice.');
                return;
              }
              await setAudioModeAsync({ allowsRecording: true, playsInSilentMode: true });
              await recorder.prepareToRecordAsync();
              recorder.record();
              setRecording(true);
            } catch (e) {
              setRecording(false);
              setErrorMsg((e as Error).message || 'Unable to access the microphone.');
            }
          }}
        />
        <Text style={{ color: colors.textMuted, fontSize: 11 }}>
          Platform: {Platform.OS}. Audio is recorded on this device. Automatic transcription is not connected yet, so review or edit the transcript before analysis.
        </Text>
        {recording ? <Text style={{ color: colors.danger, fontSize: 12, fontWeight: '800' }}>● Recording {Math.round(recorderState.durationMillis / 1000)}s</Text> : null}
        {!recording && recordingUri ? <Text style={{ color: colors.success, fontSize: 12, fontWeight: '700' }}>✓ Audio captured · {recordingDuration}s</Text> : null}

        <Input
          label="Spoken Transcript (add manually for evaluation)"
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
  hero: { borderRadius: 18, padding: 14, flexDirection: 'row', alignItems: 'center' },
  eyebrow: { fontSize: 11, fontWeight: '900', letterSpacing: 1 },
  scene: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 2 },
  title: { fontSize: 22, fontWeight: '800' },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
});
