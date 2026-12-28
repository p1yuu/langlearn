import React from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  type TextInputProps,
  type ViewStyle,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTheme } from '../theme/ThemeProvider';
import { RADII, SPACING } from '../theme/tokens';
import { useAppStore } from '../store/appStore';

export function Screen({
  children,
  scroll = true,
  style,
}: {
  children: React.ReactNode;
  scroll?: boolean;
  style?: ViewStyle;
}) {
  const { colors } = useTheme();
  const interfaceLocale = useAppStore((state) => state.interfaceLocale);
  const direction = interfaceLocale === 'ar' ? 'rtl' : 'ltr';
  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.background, direction }]}>
      {scroll ? (
        <ScrollView
          contentContainerStyle={[styles.scrollContent, { direction }, style]}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {children}
        </ScrollView>
      ) : (
        <View style={[styles.flex, { direction }, style]}>{children}</View>
      )}
    </SafeAreaView>
  );
}

export function Card({
  children,
  style,
  accessibilityLabel,
}: {
  children: React.ReactNode;
  style?: ViewStyle;
  accessibilityLabel?: string;
}) {
  const { colors } = useTheme();
  return (
    <View
      accessible={Boolean(accessibilityLabel)}
      accessibilityLabel={accessibilityLabel}
      style={[
        styles.card,
        {
          backgroundColor: colors.surface,
          borderColor: colors.border,
        },
        style,
      ]}
    >
      {children}
    </View>
  );
}

export function Button({
  title,
  onPress,
  variant = 'primary',
  disabled = false,
  loading = false,
  accessibilityLabel,
  testID,
}: {
  title: string;
  onPress: () => void;
  variant?: 'primary' | 'secondary' | 'outline' | 'danger';
  disabled?: boolean;
  loading?: boolean;
  accessibilityLabel?: string;
  testID?: string;
}) {
  const { colors } = useTheme();

  const bg =
    variant === 'primary'
      ? colors.primary
      : variant === 'secondary'
        ? colors.surfaceElevated
        : variant === 'danger'
          ? colors.danger
          : 'transparent';

  const fg =
    variant === 'primary' || variant === 'danger'
      ? colors.primaryText
      : colors.text;

  const borderColor = variant === 'outline' ? colors.border : 'transparent';

  return (
    <Pressable
      testID={testID}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? title}
      accessibilityState={{ disabled: disabled || loading }}
      disabled={disabled || loading}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        {
          backgroundColor: bg,
          borderColor,
          borderWidth: variant === 'outline' ? 1 : 0,
          opacity: disabled ? 0.5 : 1,
          transform: [{ translateY: pressed ? 2 : 0 }],
          shadowColor: variant === 'primary' ? colors.primary : '#000000',
          shadowOffset: { width: 0, height: pressed ? 1 : 4 },
          shadowOpacity: variant === 'outline' ? 0 : 0.22,
          shadowRadius: 0,
          elevation: pressed ? 1 : 4,
        },
      ]}
    >
      {loading ? (
        <ActivityIndicator color={fg} />
      ) : (
        <Text style={[styles.buttonText, { color: fg }]}>{title}</Text>
      )}
    </Pressable>
  );
}

export function Input({
  label,
  error,
  ...props
}: TextInputProps & {
  label?: string;
  error?: string;
}) {
  const { colors } = useTheme();
  return (
    <View style={styles.inputGroup}>
      {label ? (
        <Text style={[styles.label, { color: colors.textSecondary }]}>{label}</Text>
      ) : null}
      <TextInput
        placeholderTextColor={colors.textMuted}
        style={[
          styles.input,
          {
            backgroundColor: colors.surface,
            borderColor: error ? colors.danger : colors.border,
            color: colors.text,
          },
        ]}
        {...props}
        accessibilityLabel={props.accessibilityLabel ?? label}
      />
      {error ? (
        <Text accessibilityRole="alert" style={[styles.errorText, { color: colors.danger }]}>
          {error}
        </Text>
      ) : null}
    </View>
  );
}

export function Badge({
  label,
  tone = 'primary',
}: {
  label: string;
  tone?: 'primary' | 'success' | 'warning' | 'danger' | 'neutral';
}) {
  const { colors } = useTheme();
  const bg =
    tone === 'success'
      ? colors.successSoft
      : tone === 'warning'
        ? colors.warningSoft
        : tone === 'danger'
          ? colors.dangerSoft
          : tone === 'neutral'
            ? colors.surfaceElevated
            : colors.primarySoft;

  const fg =
    tone === 'success'
      ? colors.success
      : tone === 'warning'
        ? colors.warning
        : tone === 'danger'
          ? colors.danger
          : tone === 'neutral'
            ? colors.textSecondary
            : colors.primary;

  return (
    <View style={[styles.badge, { backgroundColor: bg }]}>
      <Text style={[styles.badgeText, { color: fg }]}>{label}</Text>
    </View>
  );
}

export function ProgressBar({ value }: { value: number }) {
  const { colors } = useTheme();
  const clamped = Math.max(0, Math.min(100, value));
  return (
    <View
      accessibilityRole="progressbar"
      accessibilityValue={{ min: 0, max: 100, now: clamped }}
      style={[styles.progressTrack, { backgroundColor: colors.surfaceElevated }]}
    >
      <View style={[styles.progressFill, { width: `${clamped}%`, backgroundColor: colors.primary }]} />
    </View>
  );
}

export function LoadingState({ message = 'Loading...' }: { message?: string }) {
  const { colors } = useTheme();
  return (
    <View style={styles.stateBox} accessibilityLiveRegion="polite">
      <ActivityIndicator size="large" color={colors.primary} />
      <Text style={[styles.stateText, { color: colors.textSecondary }]}>{message}</Text>
    </View>
  );
}

export function ErrorState({
  message,
  onRetry,
}: {
  message: string;
  onRetry?: () => void;
}) {
  const { colors } = useTheme();
  return (
    <Card style={styles.stateBox}>
      <Text style={[styles.errorTitle, { color: colors.danger }]}>Something went wrong</Text>
      <Text style={[styles.stateText, { color: colors.textSecondary }]}>{message}</Text>
      {onRetry ? <Button title="Try Again" variant="outline" onPress={onRetry} /> : null}
    </Card>
  );
}

export function EmptyState({
  title,
  description,
  actionTitle,
  onAction,
}: {
  title: string;
  description: string;
  actionTitle?: string;
  onAction?: () => void;
}) {
  const { colors } = useTheme();
  return (
    <Card style={styles.stateBox}>
      <Text style={[styles.emptyTitle, { color: colors.text }]}>{title}</Text>
      <Text style={[styles.stateText, { color: colors.textSecondary }]}>{description}</Text>
      {actionTitle && onAction ? <Button title={actionTitle} onPress={onAction} /> : null}
    </Card>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  flex: { flex: 1 },
  scrollContent: {
    alignSelf: 'center',
    width: '100%',
    maxWidth: 520,
    padding: SPACING.lg,
    gap: SPACING.md,
    // Keep the last interactive row above the floating/native tab bar on
    // Android. The previous value allowed quick-action labels to be clipped
    // at the ScrollView viewport on shorter devices.
    paddingBottom: 196,
  },
  card: {
    borderWidth: 1,
    borderRadius: RADII.lg,
    padding: SPACING.lg,
    gap: SPACING.sm,
  },
  button: {
    minHeight: 48,
    borderRadius: RADII.md,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: SPACING.lg,
    borderBottomWidth: 3,
    borderBottomColor: 'rgba(0,0,0,0.18)',
  },
  buttonText: {
    fontSize: 16,
    fontWeight: '600',
  },
  inputGroup: { gap: 6 },
  label: { fontSize: 14, fontWeight: '600' },
  input: {
    minHeight: 48,
    borderWidth: 1,
    borderRadius: RADII.md,
    paddingHorizontal: SPACING.md,
    fontSize: 16,
  },
  errorText: { fontSize: 12, fontWeight: '500' },
  badge: {
    alignSelf: 'flex-start',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: RADII.full,
  },
  badgeText: { fontSize: 12, fontWeight: '700' },
  progressTrack: {
    height: 8,
    borderRadius: RADII.full,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: RADII.full,
  },
  stateBox: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: SPACING.xl,
    gap: SPACING.sm,
  },
  stateText: { fontSize: 14, textAlign: 'center' },
  errorTitle: { fontSize: 16, fontWeight: '700' },
  emptyTitle: { fontSize: 17, fontWeight: '700', textAlign: 'center' },
});
