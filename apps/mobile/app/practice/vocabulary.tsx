import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import * as Speech from 'expo-speech';
import {
  Badge,
  Button,
  Card,
  EmptyState,
  ErrorState,
  Input,
  LoadingState,
  Screen,
} from '../../src/components/ui';
import { fetchDueVocabulary, submitVocabularyReview } from '../../src/lib/api';
import { useAppStore } from '../../src/store/appStore';
import { useTheme } from '../../src/theme/ThemeProvider';
import { RADII, SPACING } from '../../src/theme/tokens';

export default function VocabularyPracticeScreen() {
  const queryClient = useQueryClient();
  const { colors } = useTheme();
  const activeLanguageCode = useAppStore((s) => s.activeLanguageCode);

  const [index, setIndex] = useState(0);
  const [revealed, setRevealed] = useState(false);
  const [mode, setMode] = useState<'recognition' | 'recall'>('recognition');
  const [recallInput, setRecallInput] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [lastResult, setLastResult] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ['due_vocabulary', activeLanguageCode],
    queryFn: () => fetchDueVocabulary(activeLanguageCode),
  });

  if (isLoading) return <Screen><LoadingState message="Loading FSRS vocabulary deck..." /></Screen>;
  if (error) return <Screen><ErrorState message={(error as Error).message} onRetry={refetch} /></Screen>;

  const cards = data?.cards ?? [];
  if (cards.length === 0) {
    return (
      <Screen>
        <EmptyState
          title="No vocabulary cards due"
          description="Complete a lesson or check back later when your spaced-repetition interval matures."
        />
      </Screen>
    );
  }

  const current = cards[index % cards.length];
  const vocab = current.vocabulary as Record<string, unknown>;
  const srsState = String(current.srs_state ?? 'new');

  const handleRate = async (rating: 1 | 2 | 3 | 4) => {
    setSubmitting(true);
    setErrorMsg(null);
    try {
      const res = await submitVocabularyReview({
        vocabularyId: String(vocab.id),
        rating,
        mode,
        userResponse: recallInput.trim() || undefined,
      });
      setLastResult(`State: ${res.previousState} → ${res.newState} (next review in ${res.stabilityDays}d)`);
      setRevealed(false);
      setRecallInput('');
      setIndex((i) => i + 1);
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['due_vocabulary'] }),
        queryClient.invalidateQueries({ queryKey: ['progress_overview'] }),
        queryClient.invalidateQueries({ queryKey: ['recommendations'] }),
      ]);
    } catch (e) {
      setErrorMsg((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Screen>
      <View style={styles.rowBetween}>
        <Text style={[styles.title, { color: colors.text }]}>Vocabulary SRS</Text>
        <Badge label={`${index + 1} / ${cards.length}`} />
      </View>

      <View style={styles.modeRow}>
        {(['recognition', 'recall'] as const).map((m) => (
          <Pressable
            key={m}
            onPress={() => setMode(m)}
            style={[
              styles.pill,
              {
                backgroundColor: mode === m ? colors.primary : colors.surfaceElevated,
                borderColor: mode === m ? colors.primary : colors.border,
              },
            ]}
          >
            <Text style={{ color: mode === m ? colors.primaryText : colors.text, fontWeight: '600', textTransform: 'capitalize' }}>
              {m === 'recall' ? 'Active Recall' : 'Recognition'}
            </Text>
          </Pressable>
        ))}
      </View>

      {lastResult ? <Badge label={lastResult} tone="success" /> : null}

      <Card>
        <View style={styles.rowBetween}>
          <Badge label={`${String(vocab.level_code)} • ${srsState.toUpperCase()}`} tone="neutral" />
          <Pressable onPress={() => Speech.speak(String(vocab.term))}>
            <Text style={{ color: colors.primary, fontWeight: '700' }}>Listen</Text>
          </Pressable>
        </View>

        {mode === 'recall' ? (
          <>
            <Text style={[styles.word, { color: colors.text }]}>{String(vocab.translation_en)}</Text>
            <Text style={{ color: colors.textSecondary, fontSize: 13 }}>
              {String(vocab.definition || vocab.contextual_usage || '')}
            </Text>
            <Input
              label="Type the target word from memory"
              placeholder="Enter word..."
              value={recallInput}
              onChangeText={setRecallInput}
            />
          </>
        ) : (
          <>
            <Text style={[styles.word, { color: colors.text }]}>{String(vocab.term)}</Text>
            {vocab.phonetic ? (
              <Text style={{ color: colors.textMuted, fontSize: 13 }}>{String(vocab.phonetic)}</Text>
            ) : null}
          </>
        )}

        {revealed ? (
          <View style={[styles.revealBox, { backgroundColor: colors.surfaceElevated }]}>
            <Text style={{ color: colors.text, fontWeight: '700', fontSize: 16 }}>
              {String(vocab.term)} — {String(vocab.translation_en)}
            </Text>
            {vocab.definition ? (
              <Text style={{ color: colors.textSecondary, fontSize: 13 }}>{String(vocab.definition)}</Text>
            ) : null}
            <Text style={{ color: colors.textSecondary, fontSize: 13, fontStyle: 'italic' }}>
              &ldquo;{String(vocab.example_sentence)}&rdquo;
            </Text>
          </View>
        ) : (
          <Button title="Show Answer" variant="secondary" onPress={() => setRevealed(true)} />
        )}

        {revealed ? (
          <View style={styles.ratingRow}>
            <Button title="Again" variant="danger" loading={submitting} onPress={() => handleRate(1)} />
            <Button title="Hard" variant="outline" loading={submitting} onPress={() => handleRate(2)} />
            <Button title="Good" variant="primary" loading={submitting} onPress={() => handleRate(3)} />
            <Button title="Easy" variant="secondary" loading={submitting} onPress={() => handleRate(4)} />
          </View>
        ) : null}
      </Card>

      {errorMsg ? <Text style={{ color: colors.danger }}>{errorMsg}</Text> : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  title: { fontSize: 22, fontWeight: '800' },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  modeRow: { flexDirection: 'row', gap: SPACING.sm },
  pill: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: RADII.full, borderWidth: 1 },
  word: { fontSize: 26, fontWeight: '800', marginVertical: 4 },
  revealBox: { padding: SPACING.md, borderRadius: RADII.md, gap: 6 },
  ratingRow: { flexDirection: 'row', flexWrap: 'wrap', gap: SPACING.xs, marginTop: SPACING.xs },
});
