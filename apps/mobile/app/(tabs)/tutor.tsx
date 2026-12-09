import React, { useState } from 'react';
import { Image, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import type { AiTutorReply } from '@langlearn/shared';
import { Badge, Button, Card, Input, Screen } from '../../src/components/ui';
import { sendAiTutorMessage } from '../../src/lib/api';
import { useAppStore } from '../../src/store/appStore';
import { useTheme } from '../../src/theme/ThemeProvider';
import { RADII, SPACING } from '../../src/theme/tokens';

interface ChatTurn {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  structured?: AiTutorReply;
}

const MODES = [
  { id: 'tutor', label: 'AI Tutor' },
  { id: 'grammar_help', label: 'Grammar Help' },
  { id: 'conversation_practice', label: 'Conversation' },
] as const;

export default function TutorScreen() {
  const { colors } = useTheme();
  const { activeLanguageCode, activeConversationId, setActiveConversationId } = useAppStore();
  const [mode, setMode] = useState<'tutor' | 'grammar_help' | 'conversation_practice'>('tutor');
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [messages, setMessages] = useState<ChatTurn[]>([
    {
      id: 'welcome',
      role: 'assistant',
      text: `Hi! I am Lyra, your ${activeLanguageCode.toUpperCase()} AI Tutor. Ask me any grammar question, request examples, or practice a real conversation.`,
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
        mode,
        message: trimmed,
      });
      setActiveConversationId(res.conversationId);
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
        <Image source={require('../../assets/tutor-lyra.webp')} style={styles.avatar} />
        <View style={{ flex: 1 }}>
          <Text style={[styles.tutorName, { color: colors.text }]}>Lyra • AI Language Tutor</Text>
          <Text style={{ color: colors.textMuted, fontSize: 12 }}>
            Adapted to your {activeLanguageCode.toUpperCase()} proficiency
          </Text>
        </View>
      </View>

      <View style={styles.modeRow}>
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
      </View>

      <ScrollView contentContainerStyle={styles.chatList} style={{ flex: 1 }}>
        {messages.map((m) => (
          <Card
            key={m.id}
            style={{
              alignSelf: m.role === 'user' ? 'flex-end' : 'flex-start',
              maxWidth: '90%',
              backgroundColor: m.role === 'user' ? colors.primarySoft : colors.surface,
            }}
          >
            <Text style={{ color: colors.text, lineHeight: 20 }}>{m.text}</Text>
            {m.structured?.correctedUserMessage ? (
              <Badge label={`Correction: ${m.structured.correctedUserMessage}`} tone="warning" />
            ) : null}
            {m.structured?.grammarTip ? (
              <Text style={{ color: colors.textSecondary, fontSize: 12 }}>
                Grammar tip: {m.structured.grammarTip}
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
      </ScrollView>

      {errorMsg ? <Text style={{ color: colors.danger, paddingHorizontal: SPACING.lg }}>{errorMsg}</Text> : null}

      <View style={[styles.composer, { borderTopColor: colors.border, backgroundColor: colors.surface }]}>
        <View style={{ flex: 1 }}>
          <Input
            placeholder="Type a message or grammar question..."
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
  modeRow: { flexDirection: 'row', gap: SPACING.xs, paddingHorizontal: SPACING.lg, paddingTop: SPACING.sm },
  modePill: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: RADII.full,
    borderWidth: 1,
  },
  chatList: { padding: SPACING.lg, gap: SPACING.sm },
  composer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
    padding: SPACING.md,
    borderTopWidth: 1,
  },
});
