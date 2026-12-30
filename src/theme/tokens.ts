/**
 * Rich, luminous design system for Sahaja Yoga Canada.
 *
 * Light ("Lotus Silk"): warm sandalwood-ivory canvas with golden ambient aura,
 * royal burgundy-espresso ink, radiant marigold gold, sacred rose-vermillion,
 * peacock emerald, and celestial sapphire accents.
 *
 * Dark ("Sacred Midnight"): deep velvet indigo-plum canvas with warm amber-gold
 * luminance, rose coral, and glowing emerald surfaces.
 */

export const palette = {
  light: {
    paper: '#FBF5EC',
    paperGradientStart: '#FFF7EB',
    paperGradientMid: '#FAF0E2',
    paperGradientEnd: '#F5E9DC',
    paperSunken: '#F2E7D8',
    backdrop: '#EFE3D3',
    card: '#FFFDF9',
    cardSunken: '#F8EFE3',
    ink: '#29151B',
    inkSoft: '#6C4F57',
    inkFaint: '#7A5D65',
    rule: 'rgba(138, 82, 42, 0.13)',
    ruleStrong: 'rgba(138, 82, 42, 0.24)',

    /** Luminous marigold-saffron */
    accent: '#D96B18',
    accentDeep: '#B2470F',
    accentSoft: '#FFF0D9',
    accentInk: '#9E420C',

    /** Sacred rose-vermillion for Pujas & Today */
    hot: '#C8293A',
    hotDeep: '#981829',
    hotSoft: '#FDE8EB',

    onAccent: '#FFFDF9',
    scrim: '#1E0E14',
    dockBg: 'rgba(255, 252, 247, 0.95)',
    dockBorder: 'rgba(166, 98, 44, 0.18)',

    /** Rich gradient stops. Every stop that carries white text clears 4.5:1. */
    pujaGradStart: '#C6283B',
    pujaGradEnd: '#BF4E10',
    upNextGradStart: '#0F6B5E',
    upNextGradEnd: '#17806D',
    festivalGradStart: '#D96B18',
    festivalGradEnd: '#EFA932',
    cosmicStart: '#1D2F59',
    cosmicEnd: '#2F4D84',
    headerGradStart: '#4B1D28',
    headerGradEnd: '#8B3A1E',
  },
  dark: {
    paper: '#0F0C18',
    paperGradientStart: '#191328',
    paperGradientMid: '#120E1D',
    paperGradientEnd: '#0C0914',
    paperSunken: '#1B162B',
    backdrop: '#090710',
    card: '#1A1528',
    cardSunken: '#231D36',
    ink: '#FDF6EE',
    inkSoft: '#C3B4C9',
    inkFaint: '#A092AC',
    rule: 'rgba(247, 190, 106, 0.12)',
    ruleStrong: 'rgba(247, 190, 106, 0.22)',

    accent: '#F7A83B',
    accentDeep: '#DA7F16',
    accentSoft: 'rgba(247, 168, 59, 0.17)',
    accentInk: '#FFC978',

    hot: '#F55D71',
    hotDeep: '#C9324A',
    hotSoft: 'rgba(245, 93, 113, 0.18)',

    onAccent: '#170D0A',
    scrim: '#06040A',
    dockBg: 'rgba(26, 21, 40, 0.95)',
    dockBorder: 'rgba(247, 190, 106, 0.18)',

    pujaGradStart: '#B82339',
    pujaGradEnd: '#B9500F',
    upNextGradStart: '#0D5249',
    upNextGradEnd: '#1A7B6A',
    festivalGradStart: '#BA5812',
    festivalGradEnd: '#E49424',
    cosmicStart: '#162447',
    cosmicEnd: '#264170',
    headerGradStart: '#341524',
    headerGradEnd: '#5D2618',
  },
};

export type Palette = typeof palette.light;

export const categoryColor = {
  puja: { light: '#C8293A', dark: '#F55D71' },
  religious_festival: { light: '#A84A0A', dark: '#F7A83B' },
  astronomical: { light: '#3554A8', dark: '#8AA8FF' },
  public_program: { light: '#0D6F60', dark: '#45D0B5' },
  seminar: { light: '#92367E', dark: '#E28CD0' },
  workshop: { light: '#855905', dark: '#F0C04E' },
  other: { light: '#7A5E69', dark: '#B79DA8' },
} as const;

export const categorySoft = {
  puja: { light: '#FDE8EB', dark: 'rgba(245, 93, 113, 0.18)' },
  religious_festival: { light: '#FFF0D9', dark: 'rgba(247, 168, 59, 0.17)' },
  astronomical: { light: '#E9F0FE', dark: 'rgba(138, 168, 255, 0.17)' },
  public_program: { light: '#E2F6F2', dark: 'rgba(69, 208, 181, 0.17)' },
  seminar: { light: '#FAEAF6', dark: 'rgba(226, 140, 208, 0.17)' },
  workshop: { light: '#FCF3DC', dark: 'rgba(240, 192, 78, 0.17)' },
  other: { light: '#F4ECEF', dark: 'rgba(183, 157, 168, 0.17)' },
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
  xl: 20,
  xxl: 28,
  xxxl: 40,
} as const;

export const radius = {
  xs: 6,
  sm: 10,
  md: 14,
  lg: 18,
  xl: 24,
  xxl: 30,
  pill: 999,
} as const;

export const layout = {
  mobileMax: 580,
  desktopMax: 1140,
  desktopBreakpoint: 900,
  dockClearance: 92,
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
  display: { fontFamily: font.extrabold, fontSize: 28, lineHeight: 32, letterSpacing: -0.9 },
  title: { fontFamily: font.extrabold, fontSize: 20, lineHeight: 25, letterSpacing: -0.5 },
  heading: { fontFamily: font.bold, fontSize: 15.5, lineHeight: 20, letterSpacing: -0.25 },
  body: { fontFamily: font.regular, fontSize: 14, lineHeight: 20 },
  bodyStrong: { fontFamily: font.semibold, fontSize: 14.5, lineHeight: 20, letterSpacing: -0.15 },
  caption: { fontFamily: font.medium, fontSize: 12.5, lineHeight: 17 },
  micro: { fontFamily: font.extrabold, fontSize: 10, lineHeight: 13, letterSpacing: 1.1 },
  numeral: { fontFamily: font.semibold, fontSize: 14.5, letterSpacing: -0.2 },
} as const;

export const shadow = {
  none: {},
  subtle: {
    shadowColor: '#5A2A1A',
    shadowOpacity: 0.06,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
    elevation: 2,
  },
  card: {
    shadowColor: '#5A2A1A',
    shadowOpacity: 0.08,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 6 },
    elevation: 3,
  },
  lifted: {
    shadowColor: '#3E161E',
    shadowOpacity: 0.16,
    shadowRadius: 24,
    shadowOffset: { width: 0, height: 10 },
    elevation: 8,
  },
} as const;
