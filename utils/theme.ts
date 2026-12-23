// utils/theme.ts — Design tokens for consistent styling

export const colors = {
  // Base
  bg: '#0D0A08',
  bgCard: '#1A1411',
  bgCardHover: '#221A15',
  bgInput: '#261D18',
  surface: '#33261E',

  // Accent — warm orange/amber for energy/workout vibe
  accent: '#FF6B35',
  accentDim: '#FF6B3540',
  accentGlow: '#FF6B3520',

  // Secondary
  secondary: '#6F4E37',
  secondaryLight: '#B08968',
  secondaryDim: '#6F4E3780',

  // Text
  textPrimary: '#F5F0EB',
  textSecondary: '#A8968A',
  textDim: '#6B5D53',

  // Semantic
  success: '#4ADE80',
  warning: '#FBBF24',
  danger: '#EF4444',

  // Timer ring
  ringBg: '#261D18',
  ringActive: '#FF6B35',
  ringComplete: '#4ADE80',
};

export const spacing = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
  xxl: 48,
};

export const radii = {
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  full: 9999,
};

export const fonts = {
  // Using system fonts initially — swap to custom via expo-font later
  mono: 'monospace',       // For timer digits
  body: 'System',
  bold: 'System',
};

export const shadows = {
  card: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 6,
  },
  glow: {
    shadowColor: colors.accent,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.4,
    shadowRadius: 20,
    elevation: 8,
  },
};
