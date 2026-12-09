import React, { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Button, Card, Input, Screen } from '../../src/components/ui';
import { supabase } from '../../src/lib/supabase';
import { useTheme } from '../../src/theme/ThemeProvider';
import { SPACING } from '../../src/theme/tokens';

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
  header: { gap: 4, marginTop: SPACING.md },
  title: { fontSize: 24, fontWeight: '800' },
  subtitle: { fontSize: 14 },
});
