export const COLORS = {
  bgCanvas: '#F8F7F4',
  bgSurface: '#FFFFFF',
  bgSubtle: '#F1EFEA',
  bgHeroTint: '#EFF5F1',
  borderSubtle: '#E6E3DC',
  borderHero: '#C8DED4',

  primary: '#2F6F5E',
  primaryPressed: '#255A4C',
  primarySoft: '#E4F0EC',

  secondaryAccent: '#4E6E81',
  secondarySoft: '#EDF2F7',
  secondaryBorder: '#D8E3EC',

  textPrimary: '#1F2925',
  textSecondary: '#52605A',
  textMuted: '#596660', // WCAG AA compliant on #F8F7F4 & #F1EFEA
  textOnPrimary: '#FFFFFF',

  // Non-judgmental status tokens (STRICTLY ZERO RED)
  statusCompletedBg: '#E6F4EC',
  statusCompletedText: '#1E6B45',

  statusPartialBg: '#E8F3F5',
  statusPartialText: '#256474',

  statusRedesignBg: '#FBF3E4',
  statusRedesignBorder: '#EAD6B3',
  statusRedesignText: '#8C5E1A',

  statusAwaitingBg: '#EDF2F7',
  statusAwaitingText: '#3E5C76',

  statusPausedBg: '#F1EFEA',
  statusPausedText: '#52605A',
} as const;

export const SPACING = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
} as const;

export const RADII = {
  sm: 10,
  md: 14,
  lg: 20,
  xl: 24,
  full: 9999,
} as const;
