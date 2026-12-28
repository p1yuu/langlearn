import React, { useMemo, useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Button, Card, Input, Screen } from '../../src/components/ui';
import { LangoMascot } from '../../src/components/illustrations';
import { confirmOnboardingProfile, sendOnboardingMessage, type ConversationalLearnerProfile } from '../../src/lib/api';
import { useAppStore } from '../../src/store/appStore';
import { useTheme } from '../../src/theme/ThemeProvider';

type ChatMessage = { id: string; role: 'assistant' | 'user'; text: string };

const FIRST_MESSAGES: Record<string, string> = {
  en: 'Hi! I’m Lango. What is the most important reason you want to learn English?',
  tr: 'Merhaba! Ben Lango. İngilizce öğrenmek istemenin en önemli nedeni ne?',
  de: 'Hallo! Ich bin Lango. Was ist der wichtigste Grund, warum du Englisch lernen möchtest?',
  es: '¡Hola! Soy Lango. ¿Cuál es la razón más importante por la que quieres aprender inglés?',
  fr: 'Bonjour ! Je suis Lango. Quelle est la raison la plus importante pour laquelle tu veux apprendre l’anglais ?',
};

export default function ConversationalOnboardingScreen() {
  const router = useRouter();
  const { colors } = useTheme();
  const nativeLanguage = useAppStore((state) => state.interfaceLocale);
  const firstMessage = FIRST_MESSAGES[nativeLanguage] ?? FIRST_MESSAGES.en;
  const [messages, setMessages] = useState<ChatMessage[]>(() => [{ id: 'welcome', role: 'assistant', text: firstMessage }]);
  const [draft, setDraft] = useState('');
  const [sessionId, setSessionId] = useState<string>();
  const [profile, setProfile] = useState<ConversationalLearnerProfile | null>(null);
  const [complete, setComplete] = useState(false);
  const [busy, setBusy] = useState(false);
  const [errorText, setErrorText] = useState<string | null>(null);

  const profileLines = useMemo(() => {
    if (!profile) return [];
    return [
      ['Goal', profile.objective ?? 'To be clarified'],
      ['Professional focus', profile.professionalDomain ?? 'General English'],
      ['Daily rhythm', profile.dailyMinutes ? `${profile.dailyMinutes} minutes` : 'To be clarified'],
      ['Level', `${profile.estimatedLevel} estimate — placement will verify this`],
    ];
  }, [profile]);

  const send = async () => {
    const message = draft.trim();
    if (!message || busy) return;
    setDraft('');
    setErrorText(null);
    setMessages((current) => [...current, { id: `user-${Date.now()}`, role: 'user', text: message }]);
    setBusy(true);
    try {
      const result = await sendOnboardingMessage({ sessionId, message, nativeLanguage });
      setSessionId(result.sessionId);
      setProfile(result.profile);
      setComplete(result.isComplete);
      setMessages((current) => [...current, { id: `assistant-${Date.now()}`, role: 'assistant', text: result.isComplete ? `${result.reply}\n\n${result.nextQuestion}` : result.reply }]);
    } catch (error) {
      setErrorText((error as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const confirm = async () => {
    if (!sessionId || busy) return;
    setBusy(true);
    setErrorText(null);
    try {
      await confirmOnboardingProfile(sessionId);
      router.replace('/onboarding/goals');
    } catch (error) {
      setErrorText((error as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Screen scroll={false} style={styles.screen}>
      <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <View style={styles.header}><View style={{ flex: 1, gap: 4 }}><Text style={[styles.eyebrow, { color: colors.primary }]}>LANGO · PERSONAL SETUP</Text><Text style={[styles.title, { color: colors.text }]}>Let’s make this yours.</Text><Text style={{ color: colors.textSecondary, lineHeight: 19 }}>One question at a time. You can answer in your own language.</Text></View><LangoMascot mood={busy ? 'think' : 'teach'} size={76} /></View>
        <ScrollView style={styles.chat} contentContainerStyle={styles.chatContent} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
          {messages.map((message) => <View key={message.id} style={[styles.bubble, message.role === 'user' ? [styles.userBubble, { backgroundColor: colors.primary }] : [styles.assistantBubble, { backgroundColor: colors.surface, borderColor: colors.border }]]}><Text style={{ color: message.role === 'user' ? colors.primaryText : colors.text, lineHeight: 21 }}>{message.text}</Text></View>)}
          {complete && profile ? <Card style={styles.profileCard}><Text style={[styles.profileEyebrow, { color: colors.primary }]}>YOUR LEARNER PROFILE</Text><Text style={[styles.profileTitle, { color: colors.text }]}>Here’s what I heard</Text>{profileLines.map(([label, value]) => <View key={label} style={styles.profileRow}><Text style={{ color: colors.textMuted, fontSize: 12 }}>{label}</Text><Text style={{ color: colors.text, fontWeight: '800', flex: 1, textAlign: 'right' }}>{value}</Text></View>)}<Text style={{ color: colors.textSecondary, fontSize: 12, lineHeight: 17 }}>Your level remains an estimate until the short placement activity verifies it.</Text><View style={styles.profileActions}><Pressable accessibilityRole="button" onPress={() => router.push('/onboarding/goals')}><Text style={{ color: colors.primary, fontWeight: '800' }}>Edit choices</Text></Pressable><Button title="Confirm profile" loading={busy} onPress={confirm} /></View></Card> : null}
        </ScrollView>
        <View style={styles.composer}><Input accessibilityLabel="Your onboarding answer" placeholder="Write your answer…" value={draft} onChangeText={setDraft} onSubmitEditing={send} returnKeyType="send" editable={!busy} /><Button title={busy ? 'Thinking…' : 'Send'} loading={busy} disabled={!draft.trim()} onPress={send} /></View>
        {errorText ? <Text accessibilityRole="alert" style={{ color: colors.danger, fontSize: 12 }}>{errorText}</Text> : null}
      </KeyboardAvoidingView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  screen: { paddingTop: 10, gap: 10 },
  flex: { flex: 1 },
  header: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  eyebrow: { fontSize: 10, fontWeight: '900', letterSpacing: 1 },
  title: { fontSize: 25, fontWeight: '900', letterSpacing: -0.4 },
  chat: { flex: 1, marginTop: 8 },
  chatContent: { gap: 10, paddingVertical: 8 },
  bubble: { maxWidth: '88%', borderRadius: 18, padding: 13, borderWidth: 1 },
  userBubble: { alignSelf: 'flex-end', borderColor: 'transparent' },
  assistantBubble: { alignSelf: 'flex-start' },
  profileCard: { marginTop: 6, gap: 10 },
  profileEyebrow: { fontSize: 10, fontWeight: '900', letterSpacing: 1 },
  profileTitle: { fontSize: 20, fontWeight: '900' },
  profileRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 7, borderBottomWidth: 1, borderBottomColor: '#E7ECE8' },
  profileActions: { gap: 12, alignItems: 'center', marginTop: 4 },
  composer: { gap: 8, paddingTop: 8 },
});
