// ============================================
// TAWTAW BRAND IDENTITY
// Warm Coral + Friendly Light — Sunset Café vibes
// Single source of truth for all colors
// ============================================

export const Brand = {
  // Core brand colors — Warm Coral (friendly, inviting, human)
  primary: '#E4574E',
  primaryLight: '#F06D64',
  primaryDark: '#C94440',

  // Brand gradient (warm coral) — used for avatars, CTAs, accents
  gradient: ['#F06D64', '#E4574E'] as const,
  gradientHorizontal: ['#F06D64', '#C94440'] as const,

  // Accent — Golden Sand (warmth, highlights, badges)
  accent: '#F4C95D',
  accentLight: '#F8D97A',
  accentGradient: ['#F8D97A', '#F4C95D'] as const,

  // Secondary accent (terracotta — warm, earthy)
  pink: '#F28B50',
  pinkLight: '#F5AC7E',

  // Background system — warm off-white (daylight, café warmth)
  background: '#FFF8F4',
  surface: '#FFFFFF',
  surfaceSecondary: '#F7EFEA',
  border: '#EDE4DE',
  borderLight: '#F5EEEA',

  // Text system — warm charcoal (readable, friendly)
  text: '#2E2A2A',
  textSecondary: '#6B5E5E',
  textTertiary: '#A89C9C',
  textMuted: '#BEB2B2',

  // Status colors — clear, friendly
  success: '#4CAF50',
  successLight: '#E8F5E9',
  error: '#E53935',
  errorLight: '#FFEBEE',
  warning: '#FFB020',
  warningLight: '#FFF8E1',

  // Category colors — vibrant, distinct, friendly
  hangout: '#FF7A59',
  ride: '#4D96FF',
  tickets: '#9B5DE5',
  event: '#F15BB5',
  service: '#00A896',
  activity: '#6BCB77',
};

// Legacy Colors export (for backward compatibility with screens that import it)
export const Colors = {
  primary: Brand.primary,
  primaryLight: Brand.primaryLight,
  primaryDark: Brand.primaryDark,
  primaryGradient: Brand.gradient,
  primaryGradientHorizontal: Brand.gradientHorizontal,

  secondary: Brand.text,
  accent: Brand.accent,
  accentLight: Brand.accentLight,

  background: Brand.background,
  surface: Brand.surface,
  surfaceSecondary: Brand.surfaceSecondary,
  surfaceTertiary: Brand.border,

  darkBg: '#2E2A2A',
  darkBgSecondary: '#3A3535',
  darkSurface: 'rgba(255, 255, 255, 0.08)',
  darkSurfaceElevated: 'rgba(255, 255, 255, 0.12)',

  text: Brand.text,
  textSecondary: Brand.textSecondary,
  textTertiary: Brand.textTertiary,
  textOnDark: '#FFFFFF',
  textOnDarkSecondary: 'rgba(255, 255, 255, 0.75)',

  border: Brand.border,
  borderLight: Brand.borderLight,
  borderGlass: 'rgba(255, 255, 255, 0.12)',

  success: Brand.success,
  successLight: Brand.successLight,
  error: Brand.error,
  errorLight: Brand.errorLight,
  warning: Brand.warning,
  warningLight: Brand.warningLight,
  info: Brand.primaryLight,

  hangout: Brand.hangout,
  ride: Brand.ride,
  tickets: Brand.tickets,
  event: Brand.event,
  service: Brand.service,
  activity: Brand.activity,

  glass: 'rgba(255, 255, 255, 0.95)',
  glassDark: 'rgba(0, 0, 0, 0.55)',
  glassChip: 'rgba(255, 255, 255, 0.15)',
  glassChipBorder: 'rgba(255, 255, 255, 0.12)',

  overlay: 'rgba(46, 42, 42, 0.5)',
  overlayLight: 'rgba(46, 42, 42, 0.25)',

  gradientBordeaux: ['#F06D64', '#E4574E'] as const,
  gradientBluePurple: Brand.gradient,
  gradientPurplePink: ['#9B5DE5', '#F15BB5'] as const,
  gradientGold: ['#F8D97A', '#F4C95D'] as const,
  gradientGreen: ['#4CAF50', '#00A896'] as const,
  gradientDark: ['#2E2A2A', '#3A3535', '#2E2A2A'] as const,
  gradientHeaderLight: ['#FFF8F4', '#FFF5F0', '#FFEFEA'] as const,
  gradientOnboarding: ['#FFFFFF', '#FFF8F4', '#FFEFEA'] as const,

  glowBordeaux: 'rgba(228, 87, 78, 0.35)',
  glowPurple: 'rgba(155, 93, 229, 0.35)',
  glowPink: 'rgba(242, 139, 80, 0.35)',
  glowGold: 'rgba(244, 201, 93, 0.35)',
  glowTeal: 'rgba(0, 168, 150, 0.35)',
  glowAmber: 'rgba(244, 201, 93, 0.35)',
};

// Font family mapping — Jakarta Sans (body) + Playfair Display (headers)
export const Font = {
  regular: 'Satoshi-Regular',
  medium: 'Satoshi-Medium',
  semibold: 'Satoshi-Bold',
  bold: 'Satoshi-Bold',
  extrabold: 'Satoshi-Black',

  // Tanker — bold chunky display for titles, headers, hero text
  // Contrast with Jakarta Sans body = premium modern feel
  displayRegular: 'Tanker-Regular',
  displayMedium: 'Tanker-Regular',
  displaySemiBold: 'Tanker-Regular',
  displayBold: 'Tanker-Regular',
  displayExtraBold: 'Tanker-Regular',
  displayBlack: 'Tanker-Regular',
};

export const Typography = {
  // Display — Playfair Display serif for hero/editorial moments
  display: { fontSize: 38, fontFamily: Font.displayBold, letterSpacing: -0.8, lineHeight: 44 },
  displaySm: { fontSize: 28, fontFamily: Font.displaySemiBold, letterSpacing: -0.5, lineHeight: 34 },

  // Heading — Jakarta Sans for section headers
  h1: { fontSize: 30, fontFamily: Font.extrabold, letterSpacing: -0.5 },
  h2: { fontSize: 24, fontFamily: Font.bold, letterSpacing: -0.3 },
  h3: { fontSize: 20, fontFamily: Font.semibold, letterSpacing: -0.2 },

  // Body
  body: { fontSize: 16, fontFamily: Font.regular, lineHeight: 24 },
  bodyMedium: { fontSize: 16, fontFamily: Font.medium, lineHeight: 24 },
  bodySm: { fontSize: 14, fontFamily: Font.regular, lineHeight: 20 },

  // Utility
  caption: { fontSize: 12, fontFamily: Font.regular, lineHeight: 16 },
  label: { fontSize: 14, fontFamily: Font.semibold },
  button: { fontSize: 15, fontFamily: Font.bold, letterSpacing: 0.3 },

  // Overline — small uppercase label (section dividers, tags)
  overline: { fontSize: 11, fontFamily: Font.bold, letterSpacing: 1.5, textTransform: 'uppercase' as const },
};

export const Spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  xxl: 32,
  xxxl: 48,
  screen: 20, // consistent horizontal page padding
};

// Spring animation presets — premium micro-interactions
export const Springs = {
  // Buttons, chips — snappy response
  button: { damping: 15, stiffness: 150, mass: 0.2 },
  // Cards, modals — smooth entrance
  gentle: { damping: 20, stiffness: 120, mass: 0.8 },
  // Tabs, toggles — bouncy
  bouncy: { damping: 12, stiffness: 180, mass: 0.4 },
  // Page transitions
  page: { damping: 22, stiffness: 100, mass: 1 },
};

export const BorderRadius = {
  xs: 8,
  sm: 12,
  md: 16,
  lg: 20,
  xl: 24,
  xxl: 32,
  card: 26,   // signature card radius
  button: 18, // button pill radius
  full: 9999,
  // Nested radius formula: inner = outer - padding
  nested: (outer: number, padding: number) => Math.max(outer - padding, 4),
};

export const Shadows = {
  // Soft, diffuse shadows — premium large-radius/low-opacity technique
  sm: {
    shadowColor: '#8B7D7D',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  md: {
    shadowColor: '#8B7D7D',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.06,
    shadowRadius: 24,
    elevation: 4,
  },
  lg: {
    shadowColor: '#8B7D7D',
    shadowOffset: { width: 0, height: 16 },
    shadowOpacity: 0.08,
    shadowRadius: 40,
    elevation: 8,
  },
  xl: {
    shadowColor: '#8B7D7D',
    shadowOffset: { width: 0, height: 24 },
    shadowOpacity: 0.1,
    shadowRadius: 56,
    elevation: 12,
  },
  colored: (color: string) => ({
    shadowColor: color,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.2,
    shadowRadius: 16,
    elevation: 4,
  }),
  glow: (color: string) => ({
    shadowColor: color,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.3,
    shadowRadius: 20,
    elevation: 6,
  }),
};
