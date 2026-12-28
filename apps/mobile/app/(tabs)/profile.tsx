import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { LANGUAGE_CATALOG, SUPPORTED_LANGUAGES, type LanguageCode } from '@langlearn/shared';
import { Badge, Button, Card, LoadingState, Screen } from '../../src/components/ui';
import { fetchProfileBundle } from '../../src/lib/api';
import { supabase } from '../../src/lib/supabase';
import { useAppStore, type ThemePreference } from '../../src/store/appStore';
import { useTheme } from '../../src/theme/ThemeProvider';
import { RADII, SPACING } from '../../src/theme/tokens';
import { LangoMascot } from '../../src/components/illustrations';
import { Ionicons } from '@expo/vector-icons';

const THEMES: ThemePreference[] = ['system', 'light', 'dark'];

export default function ProfileSettingsScreen() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { colors } = useTheme();
  const [signOutError, setSignOutError] = useState<string | null>(null);
  const {
    session,
    themePreference,
    setThemePreference,
    interfaceLocale,
    setInterfaceLocale,
    resetSessionState,
  } = useAppStore();

  const { data, isLoading } = useQuery({
    queryKey: ['profile_bundle'],
    queryFn: fetchProfileBundle,
  });

  const handleSignOut = async () => {
    setSignOutError(null);
    const { error } = await supabase.auth.signOut();
    if (error) {
      setSignOutError(error.message);
      return;
    }
    queryClient.clear();
    resetSessionState();
    router.replace('/');
  };

  if (isLoading) return <Screen><LoadingState message="Loading profile..." /></Screen>;

  const usage = data?.usage;

  return (
    <Screen>
      <View style={[styles.profileHero, { backgroundColor: colors.primarySoft }]}>
        <LangoMascot mood="encourage" size={92} />
        <View style={{ flex: 1, gap: 4 }}><Text style={[styles.eyebrow, { color: colors.primary }]}>YOUR LEARNING HOME</Text><Text style={[styles.title, { color: colors.text }]}>Profile & settings</Text><Text style={{ color: colors.textSecondary }}>Shape LangLearn around the way you learn.</Text></View>
      </View>

      <Card style={{ borderColor: colors.primarySoft }}>
        <Text style={[styles.sectionTitle, { color: colors.text }]}>Account</Text>
        <View style={styles.accountRow}><View style={[styles.avatar, { backgroundColor: colors.primary }]}><Ionicons name="person" size={20} color={colors.primaryText} /></View><View style={{ flex: 1 }}><Text style={{ color: colors.text, fontWeight: '800' }}>{String(data?.profile?.display_name || 'Learner')}</Text><Text style={{ color: colors.textSecondary }}>{session?.user?.email ?? 'Signed in user'}</Text></View></View>
        <Text style={{ color: colors.textMuted, fontSize: 12 }}>
          Name: {String(data?.profile?.display_name || 'Learner')}
        </Text>
      </Card>

      <Card>
        <Text style={[styles.sectionTitle, { color: colors.text }]}>AI Usage Quota</Text>
        <View style={styles.rowBetween}>
          <Text style={{ color: colors.textSecondary }}>Daily AI Requests</Text>
          <Badge
            label={`${Number(usage?.daily_ai_requests_used ?? 0)} / ${Number(usage?.daily_ai_requests_limit ?? 30)}`}
          />
        </View>
      </Card>

      <Card>
        <Text style={[styles.sectionTitle, { color: colors.text }]}>Appearance</Text>
        <View style={styles.pillRow}>
          {THEMES.map((pref) => {
            const active = themePreference === pref;
            return (
              <Pressable
                key={pref}
                onPress={() => setThemePreference(pref)}
                style={[
                  styles.pill,
                  {
                    backgroundColor: active ? colors.primary : colors.surfaceElevated,
                    borderColor: active ? colors.primary : colors.border,
                  },
                ]}
              >
                <Text style={{ color: active ? colors.primaryText : colors.text, fontWeight: '600', textTransform: 'capitalize' }}>
                  {pref}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </Card>

      <Card>
        <Text style={[styles.sectionTitle, { color: colors.text }]}>Interface Language</Text>
        <View style={styles.pillRow}>
          {SUPPORTED_LANGUAGES.map((code: LanguageCode) => {
            const active = interfaceLocale === code;
            return (
              <Pressable
                key={code}
                onPress={() => setInterfaceLocale(code)}
                style={[
                  styles.pill,
                  {
                    backgroundColor: active ? colors.primary : colors.surfaceElevated,
                    borderColor: active ? colors.primary : colors.border,
                  },
                ]}
              >
                <Text style={{ color: active ? colors.primaryText : colors.text, fontWeight: '600' }}>
                  {LANGUAGE_CATALOG[code].nativeName}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </Card>

      <Button
        title="Change Language / Retake Assessment"
        variant="outline"
        onPress={() => router.push('/onboarding/language')}
      />
      <Button title="View Premium Options" variant="outline" onPress={() => router.push('/premium')} />
      {signOutError ? <Text accessibilityRole="alert" style={{ color: colors.danger }}>{signOutError}</Text> : null}
      <Button title="Sign Out" variant="danger" onPress={handleSignOut} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  profileHero: { borderRadius: RADII.lg, padding: SPACING.md, flexDirection: 'row', alignItems: 'center', gap: SPACING.sm },
  eyebrow: { fontSize: 11, fontWeight: '900', letterSpacing: 1 },
  title: { fontSize: 24, fontWeight: '900' },
  sectionTitle: { fontSize: 16, fontWeight: '700' },
  accountRow: { flexDirection: 'row', alignItems: 'center', gap: SPACING.sm },
  avatar: { width: 42, height: 42, borderRadius: 21, alignItems: 'center', justifyContent: 'center' },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  pillRow: { flexDirection: 'row', flexWrap: 'wrap', gap: SPACING.sm },
  pill: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: RADII.full,
    borderWidth: 1,
  },
});
