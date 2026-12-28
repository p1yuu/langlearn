import React, { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Button, Card, Input, Screen } from '../../src/components/ui';
import { supabase } from '../../src/lib/supabase';
import { useTheme } from '../../src/theme/ThemeProvider';
import { SPACING } from '../../src/theme/tokens';
import { LangoMascot } from '../../src/components/illustrations';

const ForgotSchema = z.object({
  email: z.string().email('Enter a valid email address'),
});
type ForgotForm = z.infer<typeof ForgotSchema>;

export default function ForgotPasswordScreen() {
  const { colors } = useTheme();
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const {
    control,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ForgotForm>({
    resolver: zodResolver(ForgotSchema),
    defaultValues: { email: '' },
  });

  const onSubmit = async (values: ForgotForm) => {
    setErrorMessage(null);
    setStatusMessage(null);
    const { error } = await supabase.auth.resetPasswordForEmail(values.email.trim());
    if (error) {
      setErrorMessage(error.message);
      return;
    }
    setStatusMessage('If an account exists for that email, a password reset link has been sent.');
  };

  return (
    <Screen>
      <View style={[styles.hero, { backgroundColor: colors.primarySoft }]}>
        <View style={{ flex: 1, gap: 4 }}><Text style={[styles.eyebrow, { color: colors.primary }]}>A LITTLE RESET</Text><Text style={[styles.heroCopy, { color: colors.text }]}>Lango will help you back in.</Text></View>
        <LangoMascot mood="encourage" size={82} />
      </View>
      <View style={styles.header}>
        <Text style={[styles.title, { color: colors.text }]}>Password Recovery</Text>
        <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
          Enter your email to receive a password reset link.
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
        {errorMessage ? <Text style={{ color: colors.danger }}>{errorMessage}</Text> : null}
        {statusMessage ? <Text style={{ color: colors.success }}>{statusMessage}</Text> : null}
        <Button title="Send Reset Link" loading={isSubmitting} onPress={handleSubmit(onSubmit)} />
      </Card>
    </Screen>
  );
}

const styles = StyleSheet.create({
  hero: { borderRadius: 24, padding: SPACING.md, flexDirection: 'row', alignItems: 'center' },
  eyebrow: { fontSize: 11, fontWeight: '900', letterSpacing: 1 },
  heroCopy: { fontSize: 20, fontWeight: '900' },
  header: { gap: 4, marginTop: SPACING.md },
  title: { fontSize: 24, fontWeight: '800' },
  subtitle: { fontSize: 14 },
});
