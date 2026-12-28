import { create } from 'zustand';
import type { Session } from '@supabase/supabase-js';
import type { CefrLevel, LanguageCode } from '@langlearn/shared';

export type ThemePreference = 'light' | 'dark' | 'system';
export type LearningField = 'general' | 'business' | 'medical' | 'software' | 'cybersecurity' | 'legal' | 'finance' | 'tourism' | 'aviation' | 'engineering' | 'academic' | 'hospitality';

interface AppState {
  session: Session | null;
  authInitialized: boolean;
  interfaceLocale: LanguageCode;
  activeLanguageCode: LanguageCode;
  learningField: LearningField;
  selectedGoalSlug: string;
  dailyGoalMinutes: number;
  estimatedLevel: CefrLevel;
  themePreference: ThemePreference;
  activeConversationId: string | null;

  setSession: (session: Session | null) => void;
  setAuthInitialized: (ready: boolean) => void;
  setInterfaceLocale: (locale: LanguageCode) => void;
  setActiveLanguageCode: (code: LanguageCode) => void;
  setLearningField: (field: LearningField) => void;
  setSelectedGoalSlug: (slug: string) => void;
  setDailyGoalMinutes: (minutes: number) => void;
  setEstimatedLevel: (level: CefrLevel) => void;
  setThemePreference: (pref: ThemePreference) => void;
  setActiveConversationId: (id: string | null) => void;
  resetSessionState: () => void;
}

export const useAppStore = create<AppState>((set) => ({
  session: null,
  authInitialized: false,
  interfaceLocale: 'en',
  activeLanguageCode: 'en',
  learningField: 'general',
  selectedGoalSlug: 'daily_conversation',
  dailyGoalMinutes: 15,
  estimatedLevel: 'A1',
  themePreference: 'light',
  activeConversationId: null,

  setSession: (session) => set({ session }),
  setAuthInitialized: (authInitialized) => set({ authInitialized }),
  setInterfaceLocale: (interfaceLocale) => set({ interfaceLocale }),
  setActiveLanguageCode: (activeLanguageCode) => set({ activeLanguageCode }),
  setLearningField: (learningField) => set({ learningField }),
  setSelectedGoalSlug: (selectedGoalSlug) => set({ selectedGoalSlug }),
  setDailyGoalMinutes: (dailyGoalMinutes) => set({ dailyGoalMinutes }),
  setEstimatedLevel: (estimatedLevel) => set({ estimatedLevel }),
  setThemePreference: (themePreference) => set({ themePreference }),
  setActiveConversationId: (activeConversationId) => set({ activeConversationId }),
  resetSessionState: () =>
    set({
      session: null,
      authInitialized: false,
      interfaceLocale: 'en',
      activeLanguageCode: 'en',
      learningField: 'general',
      selectedGoalSlug: 'daily_conversation',
      dailyGoalMinutes: 15,
      estimatedLevel: 'A1',
      themePreference: 'light',
      activeConversationId: null,
    }),
}));
