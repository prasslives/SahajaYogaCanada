/**
 * Modern luxury-spiritual design system for Sahaja Yoga Canada.
 * Supports crisp Sunlit Pearl (light) and Sacred Midnight (dark) with rich
 * gradient accents, glass surfaces, and bento hierarchy.
 */

export const palette = {
  light: {
    paper: '#F6F3EE',
    paperSunken: '#EDE7DE',
    backdrop: '#EAE3D8',
    card: '#FFFFFF',
    cardSunken: '#F7F2EB',
    ink: '#171219',
    inkSoft: '#5F5563',
    inkFaint: '#968B99',
    rule: 'rgba(23, 18, 25, 0.08)',
    ruleStrong: 'rgba(23, 18, 25, 0.15)',

    /** Radiant saffron-gold */
    accent: '#D4621A',
    accentDeep: '#A94110',
    accentSoft: '#FFF0E2',
    accentInk: '#9A4010',

    /** Sacred vermillion / crimson for Pujas & Today */
    hot: '#C62B24',
    hotDeep: '#961A16',
    hotSoft: '#FDEBEA',

    onAccent: '#FFFDF9',
    scrim: '#120B14',
    dockBg: 'rgba(255, 255, 255, 0.92)',
    dockBorder: 'rgba(23, 18, 25, 0.09)',

    /** Rich Bento gradient stops */
    pujaGradStart: '#C93026',
    pujaGradEnd: '#E07A26',
    upNextGradStart: '#144E43',
    upNextGradEnd: '#1F6E5C',
    festivalGradStart: '#D9721F',
    festivalGradEnd: '#E8A534',
    cosmicStart: '#12263A',
    cosmicEnd: '#1E435A',
    heroMeshTop: 'rgba(224, 122, 38, 0.12)',
    heroMeshMid: 'rgba(20, 78, 67, 0.06)',
  },
  dark: {
    paper: '#0B0A11',
    paperSunken: '#14121D',
    backdrop: '#07060B',
    card: '#161422',
    cardSunken: '#1E1B2D',
    ink: '#F6F2FA',
    inkSoft: '#B2A8BE',
    inkFaint: '#766D84',
    rule: 'rgba(246, 242, 250, 0.09)',
    ruleStrong: 'rgba(246, 242, 250, 0.18)',

    accent: '#F5A33B',
    accentDeep: '#D67B16',
    accentSoft: 'rgba(245, 163, 59, 0.16)',
    accentInk: '#FFC470',

    hot: '#F5645A',
    hotDeep: '#C93B32',
    hotSoft: 'rgba(245, 100, 90, 0.17)',

    onAccent: '#130D08',
    scrim: '#050408',
    dockBg: 'rgba(22, 20, 34, 0.92)',
    dockBorder: 'rgba(246, 242, 250, 0.12)',

    pujaGradStart: '#B92924',
    pujaGradEnd: '#D96D1F',
    upNextGradStart: '#123D36',
    upNextGradEnd: '#1C5E50',
    festivalGradStart: '#B55814',
    festivalGradEnd: '#DE8F22',
    cosmicStart: '#102234',
    cosmicEnd: '#1C3B50',
    heroMeshTop: 'rgba(245, 163, 59, 0.14)',
    heroMeshMid: 'rgba(28, 94, 80, 0.10)',
  },
};

export type Palette = typeof palette.light;

export const categoryColor = {
  puja: { light: '#C62B24', dark: '#F5645A' },
  religious_festival: { light: '#D4621A', dark: '#F5A33B' },
  astronomical: { light: '#4554A3', dark: '#9AAAF5' },
  public_program: { light: '#158066', dark: '#54CEAE' },
  seminar: { light: '#8A3B7A', dark: '#DA91CA' },
  workshop: { light: '#997110', dark: '#E5BC4E' },
  other: { light: '#746878', dark: '#A89CAF' },
} as const;

export const categorySoft = {
  puja: { light: '#FDEBEA', dark: 'rgba(245, 100, 90, 0.17)' },
  religious_festival: { light: '#FFF0E2', dark: 'rgba(245, 163, 59, 0.16)' },
  astronomical: { light: '#ECEFFE', dark: 'rgba(154, 170, 245, 0.16)' },
  public_program: { light: '#E5F7F1', dark: 'rgba(84, 206, 174, 0.16)' },
  seminar: { light: '#F8ECF6', dark: 'rgba(218, 145, 202, 0.16)' },
  workshop: { light: '#FBF4DF', dark: 'rgba(229, 188, 78, 0.16)' },
  other: { light: '#F1EEF3', dark: 'rgba(168, 156, 175, 0.16)' },
} as const;

export const categoryLabel = {
  puja: 'Puja',
  religious_festival: 'Festival',
  astronomical: 'Sky & Moon',
  public_program: 'Public Program',
  seminar: 'Seminar',
  workshop: 'Workshop',
  other: 'Other',
} as const;

export const space = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  xxl: 32,
  xxxl: 48,
} as const;

export const radius = {
  xs: 6,
  sm: 10,
  md: 14,
  lg: 20,
  xl: 26,
  xxl: 32,
  pill: 999,
} as const;

export const layout = {
  mobileMax: 600,
  desktopMax: 1160,
  desktopBreakpoint: 900,
  dockClearance: 108,
} as const;

export const font = {
  light: 'Manrope_300Light',
  regular: 'Manrope_400Regular',
  medium: 'Manrope_500Medium',
  semibold: 'Manrope_600SemiBold',
  bold: 'Manrope_700Bold',
  extrabold: 'Manrope_800ExtraBold',
} as const;

export const type = {
  display: { fontFamily: font.extrabold, fontSize: 36, lineHeight: 40, letterSpacing: -1.3 },
  title: { fontFamily: font.extrabold, fontSize: 22, lineHeight: 27, letterSpacing: -0.6 },
  heading: { fontFamily: font.bold, fontSize: 16, lineHeight: 22, letterSpacing: -0.3 },
  body: { fontFamily: font.regular, fontSize: 14.5, lineHeight: 21 },
  bodyStrong: { fontFamily: font.semibold, fontSize: 15, lineHeight: 21, letterSpacing: -0.2 },
  caption: { fontFamily: font.medium, fontSize: 13, lineHeight: 18 },
  micro: { fontFamily: font.extrabold, fontSize: 10, lineHeight: 13, letterSpacing: 1.2 },
  numeral: { fontFamily: font.semibold, fontSize: 15, letterSpacing: -0.2 },
} as const;

export const shadow = {
  none: {},
  subtle: {
    shadowColor: '#171219',
    shadowOpacity: 0.05,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 3 },
    elevation: 2,
  },
  card: {
    shadowColor: '#171219',
    shadowOpacity: 0.07,
    shadowRadius: 20,
    shadowOffset: { width: 0, height: 8 },
    elevation: 4,
  },
  lifted: {
    shadowColor: '#120B14',
    shadowOpacity: 0.16,
    shadowRadius: 32,
    shadowOffset: { width: 0, height: 14 },
    elevation: 10,
  },
} as const;
