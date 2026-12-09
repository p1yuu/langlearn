import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import type { LanguageCode } from '@langlearn/shared';
import { Badge, Button, Card, ErrorState, LoadingState, Screen } from '../../src/components/ui';
import { fetchLanguages } from '../../src/lib/api';
import { useAppStore } from '../../src/store/appStore';
import { useTheme } from '../../src/theme/ThemeProvider';
import { RADII, SPACING } from '../../src/theme/tokens';

export default function LanguageSelectionScreen() {
  const router = useRouter();
  const { colors } = useTheme();
  const { activeLanguageCode, setActiveLanguageCode } = useAppStore();

  const { data: languages, isLoading, error, refetch } = useQuery({
    queryKey: ['languages'],
    queryFn: fetchLanguages,
  });

  if (isLoading) return <Screen><LoadingState message="Loading supported languages..." /></Screen>;
  if (error) return <Screen><ErrorState message={(error as Error).message} onRetry={refetch} /></Screen>;

  return (
    <Screen>
      <Text style={[styles.title, { color: colors.text }]}>Which language do you want to learn?</Text>
      <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
        Choose your target language. Content availability is shown transparently for each track.
      </Text>

      <View style={styles.list}>
        {(languages ?? []).map((lang: Record<string, unknown>) => {
          const code = String(lang.code) as LanguageCode;
          const selected = activeLanguageCode === code;
          const status = String(lang.content_status);
          const levels = (lang.available_levels as string[]) ?? ['A1', 'A2', 'B1'];

          return (
            <Pressable
              key={code}
              accessibilityRole="button"
              accessibilityState={{ selected }}
              onPress={() => setActiveLanguageCode(code)}
            >
              <Card
                style={{
                  borderColor: selected ? colors.primary : colors.border,
                  borderWidth: selected ? 2 : 1,
                }}
              >
                <View style={styles.row}>
                  <View style={styles.flex}>
                    <Text style={[styles.langName, { color: colors.text }]}>
                      {String(lang.name)} ({String(lang.native_name)})
                    </Text>
                    <Text style={{ color: colors.textMuted, fontSize: 12 }}>
                      Available levels: {levels.join(', ')}
                    </Text>
                  </View>
                  <Badge
                    label={
                      status === 'full'
                        ? 'Full Track'
                        : status === 'partial'
                          ? 'Core + AI'
                          : 'AI Adaptive'
                    }
                    tone={status === 'full' ? 'success' : 'primary'}
                  />
                </View>
              </Card>
            </Pressable>
          );
        })}
      </View>

      <Button title="Continue to Learning Goals" onPress={() => router.push('/onboarding/goals')} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  title: { fontSize: 24, fontWeight: '800' },
  subtitle: { fontSize: 14, lineHeight: 20 },
  list: { gap: SPACING.sm },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: SPACING.sm },
  flex: { flex: 1, gap: 2 },
  langName: { fontSize: 17, fontWeight: '700' },
  pill: { borderRadius: RADII.md },
});
