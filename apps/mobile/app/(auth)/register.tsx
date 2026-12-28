import React, { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Button, Card, Input, Screen } from '../../src/components/ui';
import { supabase } from '../../src/lib/supabase';
import { trackActivationEvent } from '../../src/lib/activation';
import { useTheme } from '../../src/theme/ThemeProvider';
import { useAppStore } from '../../src/store/appStore';
import { SPACING } from '../../src/theme/tokens';
import { LangoMascot } from '../../src/components/illustrations';

const RegisterSchema = z.object({
  displayName: z.string().min(2, 'Name must be at least 2 characters'),
  email: z.string().email('Enter a valid email address'),
  password: z.string().min(8, 'Password must be at least 8 characters'),
});
type RegisterForm = z.infer<typeof RegisterSchema>;

export default function RegisterScreen() {
  const router = useRouter();
  const { colors } = useTheme();
  const interfaceLocale = useAppStore((s) => s.interfaceLocale);
  const [serverError, setServerError] = useState<string | null>(null);
  const [infoMessage, setInfoMessage] = useState<string | null>(null);

  const {
    control,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<RegisterForm>({
    resolver: zodResolver(RegisterSchema),
    defaultValues: { displayName: '', email: '', password: '' },
  });

  const onSubmit = async (values: RegisterForm) => {
    setServerError(null);
    setInfoMessage(null);
    const { data, error } = await supabase.auth.signUp({
      email: values.email.trim(),
      password: values.password,
      options: {
        data: {
          display_name: values.displayName.trim(),
          interface_language_code: interfaceLocale,
        },
      },
    });
    if (error) {
      setServerError(error.message);
      return;
    }
    if (data.session) {
      void trackActivationEvent('registration_completed', 'milestone', { interfaceLocale });
      router.replace('/onboarding/conversation');
    } else {
      setInfoMessage('Account created. Check your email to confirm, then sign in to continue. If you do not see it, check spam or use password recovery.');
    }
  };

  return (
    <Screen>
      <View style={[styles.hero, { backgroundColor: colors.primarySoft }]}>
        <View style={{ flex: 1, gap: 4 }}><Text style={[styles.eyebrow, { color: colors.primary }]}>STEP INTO YOUR STORY</Text><Text style={[styles.heroCopy, { color: colors.text }]}>Let’s build your first streak.</Text></View>
        <LangoMascot mood="celebrate" size={82} />
      </View>
      <View style={styles.header}>
        <Text style={[styles.title, { color: colors.text }]}>Create your account</Text>
        <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
          Start with a quick proficiency check and personalized plan.
        </Text>
      </View>

      <Card>
        <Controller
          control={control}
          name="displayName"
          render={({ field: { onChange, onBlur, value } }) => (
            <Input
              label="Name"
              placeholder="Alex"
              value={value}
              onBlur={onBlur}
              onChangeText={onChange}
              error={errors.displayName?.message}
            />
          )}
        />
        <Controller
          control={control}
          name="email"
          render={({ field: { onChange, onBlur, value } }) => (
            <Input
              label="Email"
              placeholder="you@example.com"
              autoCapitalize="none"
              keyboardType="email-address"
              value={value}
              onBlur={onBlur}
              onChangeText={onChange}
              error={errors.email?.message}
            />
          )}
        />
        <Controller
          control={control}
          name="password"
          render={({ field: { onChange, onBlur, value } }) => (
            <Input
              label="Password"
              placeholder="Minimum 8 characters"
              secureTextEntry
              value={value}
              onBlur={onBlur}
              onChangeText={onChange}
              error={errors.password?.message}
            />
          )}
        />

        {serverError ? (
          <Text accessibilityRole="alert" style={{ color: colors.danger, fontSize: 13 }}>
            {serverError}
          </Text>
        ) : null}
        {infoMessage ? (
          <Text style={{ color: colors.success, fontSize: 13 }}>{infoMessage}</Text>
        ) : null}

        {infoMessage ? (
          <Button title="Go to Sign In" variant="outline" onPress={() => router.replace('/(auth)/login')} />
        ) : null}

        <Button
          testID="register-submit-btn"
          title="Create Account"
          loading={isSubmitting}
          onPress={handleSubmit(onSubmit)}
        />
      </Card>
    </Screen>
  );
}

const styles = StyleSheet.create({
  hero: { borderRadius: 24, padding: SPACING.md, flexDirection: 'row', alignItems: 'center' },
  eyebrow: { fontSize: 11, fontWeight: '900', letterSpacing: 1 },
  heroCopy: { fontSize: 20, fontWeight: '900' },
  header: { gap: 4, marginTop: SPACING.md },
  title: { fontSize: 26, fontWeight: '800' },
  subtitle: { fontSize: 14 },
});
