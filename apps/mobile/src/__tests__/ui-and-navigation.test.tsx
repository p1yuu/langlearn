import React from 'react';
import { fireEvent, render, waitFor } from '@testing-library/react-native';
import { ThemeProvider } from '../theme/ThemeProvider';
import WelcomeScreen from '../../app/index';
import LoginScreen from '../../app/(auth)/login';
import { useAppStore } from '../store/appStore';

const mockPush = jest.fn();
const mockReplace = jest.fn();

jest.mock('expo-router', () => ({
  useRouter: () => ({
    push: mockPush,
    replace: mockReplace,
  }),
}));

jest.mock('react-native-safe-area-context', () => {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const { View } = require('react-native');
  return {
    SafeAreaView: View,
  };
});

describe('LangLearn Mobile UI & Navigation', () => {
  beforeEach(() => {
    mockPush.mockClear();
    mockReplace.mockClear();
    useAppStore.getState().setInterfaceLocale('en');
  });

  test('WelcomeScreen renders and switches interface locale independently', async () => {
    const { getByText, getByLabelText, getByTestId } = await render(
      <ThemeProvider>
        <WelcomeScreen />
      </ThemeProvider>
    );

    expect(getByText('LangLearn')).toBeTruthy();
    expect(getByText('Create Account')).toBeTruthy();

    await fireEvent.press(getByLabelText('Switch interface language to Türkçe'));
    await waitFor(() => {
      expect(getByText('Hesap Oluştur')).toBeTruthy();
      expect(getByText('Giriş Yap')).toBeTruthy();
    });

    await fireEvent.press(getByTestId('welcome-signup-btn'));
    expect(mockPush).toHaveBeenCalledWith('/(auth)/register');

    await fireEvent.press(getByTestId('welcome-signin-btn'));
    expect(mockPush).toHaveBeenCalledWith('/(auth)/login');
  });

  test('LoginScreen validates email and password before calling Supabase', async () => {
    const { getByTestId, getByText } = await render(
      <ThemeProvider>
        <LoginScreen />
      </ThemeProvider>
    );

    await fireEvent.press(getByTestId('login-submit-btn'));

    await waitFor(() => {
      expect(getByText('Enter a valid email address')).toBeTruthy();
      expect(getByText('Password must be at least 6 characters')).toBeTruthy();
    });
  });

  test('resetSessionState clears learner-specific state after sign out', () => {
    useAppStore.getState().setActiveLanguageCode('de');
    useAppStore.getState().setLearningField('medical');
    useAppStore.getState().setDailyGoalMinutes(45);
    useAppStore.getState().setEstimatedLevel('B2');

    useAppStore.getState().resetSessionState();

    const state = useAppStore.getState();
    expect(state.activeLanguageCode).toBe('en');
    expect(state.learningField).toBe('general');
    expect(state.dailyGoalMinutes).toBe(15);
    expect(state.estimatedLevel).toBe('A1');
  });
});
