/**
 * NOIR Design System
 * Warm monochrome palette - sophisticated, premium, high-contrast
 * Deep blacks + warm stone grays
 *
 * Palette Reference (light to dark):
 * - warm-white: #F5F3F0 (lightest - cards, elevated)
 * - stone: #E8E5E0 (main background - warm gray)
 * - sand: #D9D5CF (borders, dividers)
 * - fog: #B8B4AE (disabled states)
 * - ash: #8A8680 (placeholder text)
 * - graphite: #5C5955 (muted text)
 * - charcoal: #3D3A37 (secondary text)
 * - ink: #1A1918 (body text, interactive)
 * - void: #0A0A0A (headlines, emphasis - true black)
 */

export const Colors = {
  // Core
  black: '#000000',
  white: '#FFFFFF',
  stone: '#E8E5E0',  // warm stone - main background

  // Warm monochrome scale (9 steps from light to dark)
  gray: {
    50: '#F5F3F0',   // warm-white - cards, elevated
    100: '#E8E5E0',  // stone - main background
    200: '#D9D5CF',  // sand - borders
    300: '#C5C1BB',  // fog-light - subtle borders
    400: '#8A8680',  // ash - placeholder
    500: '#6B6866',  // mid-gray - muted text
    600: '#4A4745',  // charcoal-light - secondary
    700: '#2D2B29',  // ink-light - body text
    800: '#1A1918',  // ink - headlines
    900: '#0A0A0A',  // void - true black
  },

  // Named references for clarity
  mono: {
    warmWhite: '#F5F3F0',   // brightest - cards
    stone: '#E8E5E0',       // main background
    sand: '#D9D5CF',        // borders
    fog: '#B8B4AE',         // disabled
    ash: '#8A8680',         // placeholder
    graphite: '#5C5955',    // muted text
    charcoal: '#3D3A37',    // secondary text
    ink: '#1A1918',         // body text
    void: '#0A0A0A',        // true black
  },

  // Primary accent (using deep blacks for emphasis)
  accent: '#1A1918',        // ink - primary interactive
  accentSecondary: '#3D3A37', // charcoal - secondary
  accentGradientEnd: '#0A0A0A', // void - gradient endpoint

  // Semantic (warm-tinted to fit palette)
  success: '#3D6B4F',  // warm muted green
  error: '#9E3B32',    // warm muted red
  warning: '#A67C3D',  // warm amber
} as const;

export const Brand = {
  // Primary palette - WARM NOIR MONOCHROME
  background: Colors.mono.stone,      // #E8E5E0 - warm stone
  foreground: Colors.mono.ink,        // #1A1918 - deep ink

  // Cards & surfaces (subtle elevation with warm white)
  card: Colors.mono.warmWhite,        // #F5F3F0 - warm white cards
  cardElevated: Colors.white,
  cardBorder: Colors.mono.sand,       // #D9D5CF - warm border

  // Text hierarchy (dark on light)
  text: Colors.mono.void,             // #0A0A0A - headlines, emphasis
  textSecondary: Colors.mono.ink,     // #1A1918 - body text
  textMuted: Colors.mono.graphite,    // #5C5955 - muted, captions

  // Interactive - using deep blacks for contrast
  accent: Colors.mono.ink,            // #1A1918
  accentLight: Colors.mono.charcoal,  // #3D3A37
  accentDark: Colors.mono.void,       // #0A0A0A
  accentForeground: Colors.mono.warmWhite,

  // Gradient (subtle dark gradient for special elements)
  gradientStart: Colors.mono.charcoal,  // #3D3A37
  gradientEnd: Colors.mono.void,        // #0A0A0A

  // UI elements
  border: Colors.mono.sand,           // #D9D5CF
  divider: Colors.mono.fog,           // #B8B4AE

  // Buttons
  buttonPrimary: Colors.mono.void,        // #0A0A0A
  buttonPrimaryText: Colors.mono.warmWhite,
  buttonSecondary: Colors.mono.sand,      // #D9D5CF
  buttonSecondaryText: Colors.mono.ink,

  // Glow effects (warm gray glow for Orb)
  glow: Colors.mono.ash,              // #8A8680
  glowSecondary: Colors.mono.charcoal, // #3D3A37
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
  sm: 6,
  md: 10,
  lg: 14,
  xl: 18,
  full: 9999, // Pills, circles
} as const;

export const Shadows = {
  sm: {
    shadowColor: Colors.black,
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 2,
    elevation: 1,
  },
  md: {
    shadowColor: Colors.black,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 6,
    elevation: 3,
  },
  lg: {
    shadowColor: Colors.black,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 12,
    elevation: 6,
  },
  // Subtle glow for interactive elements (warm monochrome)
  glow: {
    shadowColor: Colors.mono.ash,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.25,
    shadowRadius: 12,
    elevation: 8,
  },
  glowDark: {
    shadowColor: Colors.mono.ink,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.2,
    shadowRadius: 10,
    elevation: 6,
  },
} as const;
