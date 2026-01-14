/**
 * MONOCHROMIA Design System
 * Minimalist monochromatic dark theme with Space Grotesk typography
 *
 * Palette Reference:
 * - black: #000000
 * - chinese-black: #141414
 * - eerie-black: #1B1B1B
 * - night-rider: #2E2E2E
 * - chinese-white: #E1E1E1
 * - anti-flash-white: #F3F3F3
 * - white: #FFFFFF
 */

export const Colors = {
  // Core
  black: '#000000',
  white: '#FFFFFF',

  // MONOCHROMIA Grays (dark mode optimized)
  gray: {
    50: '#141414',   // chinese-black - card backgrounds
    100: '#1B1B1B',  // eerie-black - subtle backgrounds
    200: '#2E2E2E',  // night-rider - borders, dividers
    300: '#4A4A4A',  // disabled states
    400: '#6B6B6B',  // placeholder text
    500: '#8C8C8C',  // muted text
    600: '#ADADAD',  // secondary text
    700: '#D4D4D4',  // body text
    800: '#E1E1E1',  // chinese-white - headlines
    900: '#F3F3F3',  // anti-flash-white - high contrast
  },

  // Accent (monochromatic)
  accent: '#E1E1E1',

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
  // Font family - body text
  family: {
    regular: 'SpaceGrotesk_400Regular',
    medium: 'SpaceGrotesk_500Medium',
    semibold: 'SpaceGrotesk_600SemiBold',
    bold: 'SpaceGrotesk_700Bold',
  },
  // Font family - headers (sci-fi aesthetic)
  header: {
    medium: 'Exo2_500Medium',
    semibold: 'Exo2_600SemiBold',
    bold: 'Exo2_700Bold',
  },
  // Font family - monospace (terminal/code aesthetic)
  mono: {
    regular: 'SpaceMono_400Regular',
    bold: 'SpaceMono_700Bold',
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
  sm: 5,      // MONOCHROMIA: 5px
  md: 8,      // MONOCHROMIA: 8px
  lg: 8,      // Consolidated to 8px
  xl: 12,     // Slightly larger for special elements
  full: 9999, // Pills, circles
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
