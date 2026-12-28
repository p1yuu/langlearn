export interface ThemeColors {
  background: string;
  surface: string;
  surfaceElevated: string;
  text: string;
  textSecondary: string;
  textMuted: string;
  primary: string;
  primaryText: string;
  primarySoft: string;
  accent: string;
  success: string;
  successSoft: string;
  warning: string;
  warningSoft: string;
  danger: string;
  dangerSoft: string;
  border: string;
}

export const LIGHT_COLORS: ThemeColors = {
  background: '#F6F8F7',
  surface: '#FFFFFF',
  surfaceElevated: '#EEF3F1',
  text: '#132A2B',
  textSecondary: '#496261',
  textMuted: '#758786',
  primary: '#197565',
  primaryText: '#FFFFFF',
  primarySoft: '#D8EEE8',
  accent: '#D9A631',
  success: '#2E9B72',
  successSoft: '#DDF2E8',
  warning: '#B97817',
  warningSoft: '#FFF1D2',
  danger: '#DC2626',
  dangerSoft: '#FEE2E2',
  border: '#DDE8E4',
};

export const DARK_COLORS: ThemeColors = {
  background: '#0B1120',
  surface: '#111827',
  surfaceElevated: '#1E293B',
  text: '#F8FAFC',
  textSecondary: '#CBD5E1',
  textMuted: '#94A3B8',
  primary: '#3B82F6',
  primaryText: '#FFFFFF',
  primarySoft: '#1E3A8A',
  accent: '#38BDF8',
  success: '#22C55E',
  successSoft: '#14532D',
  warning: '#F59E0B',
  warningSoft: '#78350F',
  danger: '#EF4444',
  dangerSoft: '#7F1D1D',
  border: '#1F2937',
};

export const SPACING = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  xxl: 32,
} as const;

export const RADII = {
  sm: 8,
  md: 12,
  lg: 16,
  full: 999,
} as const;
