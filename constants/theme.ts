/**
 * Forge Design System
 * Premium B&W dark theme with Urbanist typography
 */

export const Colors = {
  // Core
  black: '#000000',
  white: '#FFFFFF',

  // Grays (dark mode optimized)
  gray: {
    50: '#171717',   // Darkest - card backgrounds
    100: '#1C1C1C',  // Subtle backgrounds
    200: '#262626',  // Borders, dividers
    300: '#404040',  // Disabled states
    400: '#525252',  // Placeholder text
    500: '#737373',  // Muted text
    600: '#A3A3A3',  // Secondary text
    700: '#D4D4D4',  // Primary text
    800: '#E5E5E5',  // Headlines
    900: '#FAFAFA',  // High contrast
  },

  // Accent
  accent: '#A3A3A3',

  // Semantic (used sparingly)
  success: '#22C55E',
  error: '#EF4444',
  warning: '#F59E0B',
} as const;

export const Brand = {
  // Primary palette
  background: Colors.black,
  foreground: Colors.white,

  // Cards & surfaces
  card: Colors.gray[50],
  cardBorder: Colors.gray[200],

  // Text hierarchy
  text: Colors.gray[800],
  textSecondary: Colors.gray[600],
  textMuted: Colors.gray[500],

  // Interactive
  accent: Colors.accent,
  accentForeground: Colors.black,

  // UI elements
  border: Colors.gray[200],
  divider: Colors.gray[100],

  // Buttons
  buttonPrimary: Colors.white,
  buttonPrimaryText: Colors.black,
  buttonSecondary: Colors.gray[100],
  buttonSecondaryText: Colors.gray[800],
} as const;

export const Typography = {
  // Font family
  family: {
    regular: 'Urbanist_400Regular',
    medium: 'Urbanist_500Medium',
    semibold: 'Urbanist_600SemiBold',
    bold: 'Urbanist_700Bold',
  },

  // Font sizes
  size: {
    xs: 12,
    sm: 14,
    base: 16,
    lg: 18,
    xl: 20,
    '2xl': 24,
    '3xl': 30,
    '4xl': 36,
    '5xl': 48,
  },

  // Line heights
  leading: {
    tight: 1.1,
    snug: 1.25,
    normal: 1.5,
    relaxed: 1.625,
  },

  // Letter spacing
  tracking: {
    tighter: -0.5,
    tight: -0.25,
    normal: 0,
    wide: 0.5,
  },
} as const;

export const Spacing = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
  '2xl': 48,
  '3xl': 64,
} as const;

export const BorderRadius = {
  none: 0,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  full: 9999,
} as const;

export const Shadows = {
  sm: {
    shadowColor: Colors.black,
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.3,
    shadowRadius: 2,
    elevation: 1,
  },
  md: {
    shadowColor: Colors.black,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.4,
    shadowRadius: 8,
    elevation: 3,
  },
  lg: {
    shadowColor: Colors.black,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.5,
    shadowRadius: 16,
    elevation: 6,
  },
} as const;
