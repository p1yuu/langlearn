import React, { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useQuery } from '@tanstack/react-query';
import type { AiTutorReply, TeachingMode } from '@langlearn/shared';
import { Badge, Button, Card, Input, Screen } from '../../src/components/ui';
import { fetchProfileBundle, sendAiTutorMessage } from '../../src/lib/api';
import { useAppStore } from '../../src/store/appStore';
import { useTheme } from '../../src/theme/ThemeProvider';
import { RADII, SPACING } from '../../src/theme/tokens';
import { LangoMascot } from '../../src/components/illustrations';

interface ChatTurn {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  structured?: AiTutorReply;
}

const MODES: { id: TeachingMode; label: string }[] = [
  { id: 'explain', label: 'Explain' },
  { id: 'practice', label: 'Practice' },
  { id: 'conversation', label: 'Conversation' },
  { id: 'grammar', label: 'Grammar' },
  { id: 'vocabulary', label: 'Vocabulary' },
  { id: 'revision', label: 'Revision' },
  { id: 'exam_prep', label: 'Exam Prep' },
];

export default function TutorScreen() {
  const { colors } = useTheme();
  const { activeLanguageCode, learningField, setLearningField, activeConversationId, setActiveConversationId } = useAppStore();
  const profileQuery = useQuery({ queryKey: ['profile_bundle'], queryFn: fetchProfileBundle });
  useEffect(() => {
    const persistedField = profileQuery.data?.activeLanguageProfile?.learning_field_code;
    if (persistedField) setLearningField(persistedField as typeof learningField);
  }, [profileQuery.data, setLearningField]);
  const [mode, setMode] = useState<TeachingMode>('explain');
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [contextInfo, setContextInfo] = useState<string | null>(null);
  const [messages, setMessages] = useState<ChatTurn[]>([
    {
      id: 'welcome',
      role: 'assistant',
      text: `Hi! I am Lyra (AI Teacher 2.0) for ${activeLanguageCode.toUpperCase()}. Choose a teaching mode above—I adapt to your CEFR level, weak areas, and recent mistakes.`,
    },
  ]);

  const handleSend = async () => {
    const trimmed = input.trim();
    if (!trimmed || sending) return;

    const userTurn: ChatTurn = { id: `${Date.now()}-u`, role: 'user', text: trimmed };
    setMessages((prev) => [...prev, userTurn]);
    setInput('');
    setSending(true);
    setErrorMsg(null);

    try {
      const res = await sendAiTutorMessage({
        conversationId: activeConversationId ?? undefined,
        languageCode: activeLanguageCode,
        learningField,
        mode,
        message: trimmed,
      });
      setActiveConversationId(res.conversationId);
      if (res.studentContext) {
        setContextInfo(
          `Level ${res.studentContext.level} • ${res.studentContext.weakAreasCount} weak area(s) • ${res.studentContext.dueVocabCount} due vocab`
        );
      }
      setMessages((prev) => [
        ...prev,
        {
          id: `${Date.now()}-a`,
          role: 'assistant',
          text: res.reply.reply,
          structured: res.reply,
        },
      ]);
    } catch (e) {
      setErrorMsg((e as Error).message);
    } finally {
      setSending(false);
    }
  };

  return (
    <Screen scroll={false} style={styles.container}>
      <View style={[styles.tutorHeader, { borderBottomColor: colors.border, backgroundColor: colors.surface }]}>
        <LangoMascot mood="teach" size={58} />
        <View style={{ flex: 1 }}>
          <Text style={[styles.tutorName, { color: colors.text }]}>Lango • AI Teacher 2.0</Text>
          <Text style={{ color: colors.textMuted, fontSize: 12 }}>
            {contextInfo ?? `Adapted to ${learningField === 'general' ? 'General English' : `${learningField} English`} • ${activeLanguageCode.toUpperCase()} proficiency`}
          </Text>
        </View>
      </View>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.modeRow} style={{ flexGrow: 0 }}>
        {MODES.map((m) => {
          const active = mode === m.id;
          return (
            <Pressable
              key={m.id}
              onPress={() => setMode(m.id)}
              style={[
                styles.modePill,
                {
                  backgroundColor: active ? colors.primary : colors.surfaceElevated,
                  borderColor: active ? colors.primary : colors.border,
                },
              ]}
            >
              <Text style={{ color: active ? colors.primaryText : colors.text, fontWeight: '600', fontSize: 12 }}>
                {m.label}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>

      <ScrollView contentContainerStyle={styles.chatList} style={{ flex: 1 }}>
        {messages.map((m) => (
          <Card
            key={m.id}
            style={{
              alignSelf: m.role === 'user' ? 'flex-end' : 'flex-start',
              maxWidth: '92%',
              backgroundColor: m.role === 'user' ? colors.primarySoft : colors.surface,
            }}
          >
            <Text style={{ color: colors.text, lineHeight: 20 }}>{m.text}</Text>
            {m.structured?.socraticHint ? (
              <Badge label={`Hint: ${m.structured.socraticHint}`} tone="primary" />
            ) : null}
            {m.structured?.mistakeBreakdown ? (
              <View style={[styles.breakdownBox, { backgroundColor: colors.warningSoft }]}>
                <Text style={{ color: colors.text, fontWeight: '700', fontSize: 12 }}>
                  Error: {m.structured.mistakeBreakdown.exactError}
                </Text>
                <Text style={{ color: colors.textSecondary, fontSize: 12 }}>
                  Why: {m.structured.mistakeBreakdown.whyIncorrect}
                </Text>
                <Text style={{ color: colors.success, fontWeight: '700', fontSize: 12 }}>
                  Correct: {m.structured.mistakeBreakdown.correctedVersion}
                </Text>
                <Text style={{ color: colors.textSecondary, fontSize: 12 }}>
                  Rule: {m.structured.mistakeBreakdown.underlyingRule}
                </Text>
                <Text style={{ color: colors.textSecondary, fontSize: 12 }}>
                  Example: {m.structured.mistakeBreakdown.newExample}
                </Text>
                <Text style={{ color: colors.primary, fontSize: 12, fontWeight: '600' }}>
                  Check: {m.structured.mistakeBreakdown.verificationQuestion}
                </Text>
              </View>
            ) : null}
            {m.structured?.grammarTip ? (
              <Text style={{ color: colors.textSecondary, fontSize: 12 }}>
                Tip: {m.structured.grammarTip}
              </Text>
            ) : null}
            {m.structured?.followUpQuestion ? (
              <Pressable onPress={() => setInput(m.structured?.followUpQuestion ?? '')}>
                <Text style={{ color: colors.primary, fontSize: 12, fontWeight: '600' }}>
                  Next prompt: {m.structured.followUpQuestion}
                </Text>
              </Pressable>
            ) : null}
          </Card>
        ))}
        {messages.length === 1 ? (
          <View style={styles.starterPanel}>
            <Text style={[styles.starterEyebrow, { color: colors.primary }]}>FOCUSED PRACTICE</Text>
            <Text style={[styles.starterTitle, { color: colors.text }]}>What would you like to work on?</Text>
            <View style={styles.starterGrid}>
              {[
                'Prepare for a meeting',
                'Improve this sentence',
                'Practice medical vocabulary',
              ].map((prompt) => (
                <Pressable key={prompt} onPress={() => setInput(prompt)} style={[styles.starterChip, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                  <Text style={{ color: colors.textSecondary, fontSize: 12, fontWeight: '700' }}>{prompt}</Text>
                </Pressable>
              ))}
            </View>
          </View>
        ) : null}
      </ScrollView>

      {errorMsg ? <Text style={{ color: colors.danger, paddingHorizontal: SPACING.lg }}>{errorMsg}</Text> : null}

      <View style={[styles.composer, { borderTopColor: colors.border, backgroundColor: colors.surface }]}>
        <View style={{ flex: 1 }}>
          <Input
            placeholder="Ask a question or write a sentence..."
            value={input}
            onChangeText={setInput}
          />
        </View>
        <Button title="Send" loading={sending} disabled={!input.trim()} onPress={handleSend} />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  tutorHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.md,
    padding: SPACING.md,
    borderBottomWidth: 1,
  },
  avatar: { width: 44, height: 44, borderRadius: 22 },
  tutorName: { fontSize: 16, fontWeight: '700' },
  modeRow: { flexDirection: 'row', gap: SPACING.xs, paddingHorizontal: SPACING.lg, paddingVertical: SPACING.sm },
  modePill: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: RADII.full,
    borderWidth: 1,
  },
  chatList: { padding: SPACING.lg, gap: SPACING.sm },
  starterPanel: { marginTop: 4, gap: 9 },
  starterEyebrow: { fontSize: 10, fontWeight: '900', letterSpacing: 1 },
  starterTitle: { fontSize: 18, fontWeight: '800' },
  starterGrid: { gap: 8 },
  starterChip: { minHeight: 44, borderWidth: 1, borderRadius: 12, justifyContent: 'center', paddingHorizontal: 14 },
  breakdownBox: { padding: SPACING.sm, borderRadius: RADII.sm, gap: 3 },
  composer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
    padding: SPACING.md,
    borderTopWidth: 1,
  },
});
