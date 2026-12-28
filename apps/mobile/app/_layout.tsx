import React, { useEffect } from 'react';
import { Stack, useRouter, useSegments } from 'expo-router';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { StatusBar } from 'expo-status-bar';
import { ThemeProvider, useTheme } from '../src/theme/ThemeProvider';
import { supabase } from '../src/lib/supabase';
import { useAppStore } from '../src/store/appStore';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      staleTime: 30_000,
    },
  },
});

function AuthGate({ children }: { children: React.ReactNode }) {
  const { session, authInitialized, setSession, setAuthInitialized } = useAppStore();
  const segments = useSegments();
  const router = useRouter();

  useEffect(() => {
    let mounted = true;
    supabase.auth.getSession().then(({ data }) => {
      if (!mounted) return;
      setSession(data.session ?? null);
      setAuthInitialized(true);
    });

    const { data: sub } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession);
      setAuthInitialized(true);
    });

    return () => {
      mounted = false;
      sub.subscription.unsubscribe();
    };
  }, [setSession, setAuthInitialized]);

  useEffect(() => {
    if (!authInitialized) return;
    const rootSegment = segments[0];
    const isPublicRoute = !rootSegment || rootSegment === '(auth)';

    if (!session && !isPublicRoute) {
      router.replace('/');
    } else if (session && (rootSegment === '(auth)' || !rootSegment)) {
      router.replace('/(tabs)/home');
    }
  }, [session, authInitialized, segments, router]);

  return <>{children}</>;
}

function RootNavigator() {
  const { colors, isDark } = useTheme();
  return (
    <>
      <StatusBar style={isDark ? 'light' : 'dark'} />
      <Stack
        screenOptions={{
          headerStyle: { backgroundColor: colors.surface },
          headerTintColor: colors.text,
          contentStyle: { backgroundColor: colors.background },
          headerShadowVisible: false,
        }}
      >
        <Stack.Screen name="index" options={{ headerShown: false }} />
        <Stack.Screen name="(auth)/login" options={{ title: 'Sign In' }} />
        <Stack.Screen name="(auth)/register" options={{ title: 'Create Account' }} />
        <Stack.Screen name="(auth)/forgot-password" options={{ title: 'Reset Password' }} />
        <Stack.Screen name="onboarding/language" options={{ title: 'Choose Language' }} />
        <Stack.Screen name="onboarding/conversation" options={{ title: 'Meet Lango' }} />
        <Stack.Screen name="onboarding/goals" options={{ title: 'Learning Goals' }} />
        <Stack.Screen name="onboarding/placement" options={{ title: 'Placement Assessment' }} />
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="lesson/[id]" options={{ title: 'Lesson' }} />
        <Stack.Screen name="practice/vocabulary" options={{ title: 'Vocabulary SRS' }} />
        <Stack.Screen name="practice/writing" options={{ title: 'Writing Studio' }} />
        <Stack.Screen name="practice/speaking" options={{ title: 'Speaking Practice' }} />
        <Stack.Screen name="premium" options={{ title: 'Premium' }} />
      </Stack>
    </>
  );
}

export default function RootLayout() {
  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider>
        <AuthGate>
          <RootNavigator />
        </AuthGate>
      </ThemeProvider>
    </QueryClientProvider>
  );
}
