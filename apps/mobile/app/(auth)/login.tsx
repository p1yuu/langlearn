import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Button, Card, Input, Screen } from '../../src/components/ui';
import { supabase } from '../../src/lib/supabase';
import { trackActivationEvent } from '../../src/lib/activation';
import { useTheme } from '../../src/theme/ThemeProvider';
import { SPACING } from '../../src/theme/tokens';
import { LangoMascot } from '../../src/components/illustrations';

const LoginSchema = z.object({
  email: z.string().email('Enter a valid email address'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
});
type LoginForm = z.infer<typeof LoginSchema>;

export default function LoginScreen() {
  const router = useRouter();
  const { colors } = useTheme();
  const [serverError, setServerError] = useState<string | null>(null);

  const {
    control,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginForm>({
    resolver: zodResolver(LoginSchema),
    defaultValues: { email: '', password: '' },
  });

  const onSubmit = async (values: LoginForm) => {
    setServerError(null);
    const { data, error } = await supabase.auth.signInWithPassword({
      email: values.email.trim(),
      password: values.password,
    });
    if (error) {
      setServerError(error.message);
      return;
    }
    void trackActivationEvent('registration_completed', 'milestone', { confirmedLogin: true });
    const { data: profile } = await supabase.from('profiles').select('onboarding_completed').eq('id', data.user.id).maybeSingle();
    router.replace(profile?.onboarding_completed ? '/(tabs)/home' : '/onboarding/conversation');
  };

  return (
    <Screen>
      <View style={[styles.hero, { backgroundColor: colors.primarySoft }]}>
        <View style={{ flex: 1, gap: 4 }}><Text style={[styles.eyebrow, { color: colors.primary }]}>YOUR TRAIL IS WAITING</Text><Text style={[styles.heroCopy, { color: colors.text }]}>Ready for one more small win?</Text></View>
        <LangoMascot mood="wave" size={82} />
      </View>
      <View style={styles.header}>
        <Text style={[styles.title, { color: colors.text }]}>Welcome back</Text>
        <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
          Sign in to continue your personalized curriculum.
        </Text>
      </View>

      <Card>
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
              placeholder="••••••••"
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

        <Button
          testID="login-submit-btn"
          title="Sign In"
          loading={isSubmitting}
          onPress={handleSubmit(onSubmit)}
        />

        <Pressable
          accessibilityRole="link"
          accessibilityLabel="Forgot password?"
          onPress={() => router.push('/(auth)/forgot-password')}
          style={styles.linkBtn}
        >
          <Text style={{ color: colors.primary, fontWeight: '600' }}>Forgot password?</Text>
        </Pressable>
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
  linkBtn: { alignSelf: 'center', paddingVertical: SPACING.sm },
});
