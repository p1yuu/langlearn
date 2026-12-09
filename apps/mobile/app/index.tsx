import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { getInterfaceStrings, LANGUAGE_CATALOG, SUPPORTED_LANGUAGES } from '@langlearn/shared';
import { Badge, Button, Card, Screen } from '../src/components/ui';
import { useTheme } from '../src/theme/ThemeProvider';
import { useAppStore } from '../src/store/appStore';
import { RADII, SPACING } from '../src/theme/tokens';

export default function WelcomeScreen() {
  const router = useRouter();
  const { colors } = useTheme();
  const { interfaceLocale, setInterfaceLocale } = useAppStore();
  const t = getInterfaceStrings(interfaceLocale);

  return (
    <Screen>
      <View style={styles.hero}>
        <Badge label="AI Language Platform" />
        <Text style={[styles.title, { color: colors.text }]}>{t.appName}</Text>
        <Text style={[styles.subtitle, { color: colors.textSecondary }]}>{t.welcomeTagline}</Text>
      </View>

      <Card>
        <Text style={[styles.sectionTitle, { color: colors.text }]}>What you get</Text>
        <Text style={[styles.item, { color: colors.textSecondary }]}>
          • A1–C2 placement assessment across grammar, vocabulary, reading & writing
        </Text>
        <Text style={[styles.item, { color: colors.textSecondary }]}>
          • Personalized learning plan adapted to your goals and weak areas
        </Text>
        <Text style={[styles.item, { color: colors.textSecondary }]}>
          • AI-powered answer correction & conversational tutor
        </Text>
      </Card>

      <Card>
        <Text style={[styles.sectionTitle, { color: colors.text }]}>Interface Language</Text>
        <View style={styles.localeRow}>
          {SUPPORTED_LANGUAGES.map((code) => {
            const active = interfaceLocale === code;
            return (
              <Pressable
                key={code}
                accessibilityRole="button"
                accessibilityLabel={`Switch interface language to ${LANGUAGE_CATALOG[code].nativeName}`}
                onPress={() => setInterfaceLocale(code)}
                style={[
                  styles.localePill,
                  {
                    backgroundColor: active ? colors.primary : colors.surfaceElevated,
                    borderColor: active ? colors.primary : colors.border,
                  },
                ]}
              >
                <Text style={{ color: active ? colors.primaryText : colors.text, fontWeight: '600', fontSize: 13 }}>
                  {LANGUAGE_CATALOG[code].nativeName}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </Card>

      <View style={styles.actions}>
        <Button
          testID="welcome-signup-btn"
          title={t.signUp}
          onPress={() => router.push('/(auth)/register')}
        />
        <Button
          testID="welcome-signin-btn"
          title={t.signIn}
          variant="outline"
          onPress={() => router.push('/(auth)/login')}
        />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  hero: {
    marginTop: SPACING.xl,
    gap: SPACING.sm,
  },
  title: {
    fontSize: 34,
    fontWeight: '800',
    letterSpacing: -0.5,
  },
  subtitle: {
    fontSize: 16,
    lineHeight: 23,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
  },
  item: {
    fontSize: 14,
    lineHeight: 21,
  },
  localeRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: SPACING.sm,
  },
  localePill: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: RADII.full,
    borderWidth: 1,
  },
  actions: {
    marginTop: SPACING.md,
    gap: SPACING.sm,
  },
});
