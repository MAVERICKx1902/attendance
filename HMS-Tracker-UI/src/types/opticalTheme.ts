export type ColorThemeMode = 'wine-red' | 'cobalt-blue' | 'imperial-emerald';

export interface ThemeColors {
  pageBg: string;
  cardBg: string;
  cardBorder: string;
  inputBg: string;
  inputBorder: string;
  inputFocusBorder: string;
  inputFocusRing: string;
  inputText: string;
  inputPlaceholder: string;
  labelColor: string;
  linkColor: string;
  linkHoverColor: string;
  btnBg: string;
  btnBorder: string;
  btnGlow: string;
  btnText: string;
  btnHoverBg: string;
  btnActiveBg: string;
  badgeBg: string;
  badgeBorder: string;
  badgeText: string;
}

export interface OpticalWaterPalette {
  trough: [number, number, number];       // u_colorDeep
  midTone: [number, number, number];      // u_colorMid
  crest: [number, number, number];        // u_colorShallow
  highlight: [number, number, number];    // u_colorHighlight
  absorption: [number, number, number];   // u_absorptionCoeff
}

export interface OpticalThemeConfig {
  id: ColorThemeMode;
  name: string;
  tagline: string;
  toastColor: string;
  cheatCodes: string[];
  water: OpticalWaterPalette;
  dark: ThemeColors;
  light: ThemeColors;
}

export const OPTICAL_THEMES: Record<ColorThemeMode, OpticalThemeConfig> = {
  'wine-red': {
    id: 'wine-red',
    name: 'Velvet Wine Red',
    tagline: 'Deep Bordeaux & Ruby Crimson',
    toastColor: '#FA476B',
    cheatCodes: ['red', 'wine'],
    water: {
      trough: [0.18, 0.02, 0.06],         // #2E050F
      midTone: [0.78, 0.10, 0.25],        // #C71A40
      crest: [0.98, 0.28, 0.42],          // #FA476B
      highlight: [1.0, 0.92, 0.94],       // #FFEBF0
      absorption: [0.42, 2.42, 2.02]      // vec3(0.42, 2.42, 2.02)
    },
    dark: {
      pageBg: '#080608',
      cardBg: '#0F0A0D',
      cardBorder: '#23181E',
      inputBg: '#160F13',
      inputBorder: '#2B1D24',
      inputFocusBorder: '#FA476B',
      inputFocusRing: 'rgba(250, 71, 107, 0.25)',
      inputText: '#FFFFFF',
      inputPlaceholder: '#7A6B72',
      labelColor: '#D1C2C9',
      linkColor: '#FB7185',
      linkHoverColor: '#FDA4AF',
      btnBg: '#16050A',
      btnBorder: '#E11D48',
      btnGlow: '0 0 20px rgba(225, 29, 72, 0.45), inset 0 1px 1px rgba(255, 255, 255, 0.25)',
      btnText: '#FFFFFF',
      btnHoverBg: '#240A12',
      btnActiveBg: '#100307',
      badgeBg: 'rgba(255, 234, 240, 0.18)',
      badgeBorder: 'rgba(255, 234, 240, 0.34)',
      badgeText: 'rgba(255, 255, 255, 0.95)'
    },
    light: {
      pageBg: '#F3EEF0',
      cardBg: '#FFFFFF',
      cardBorder: '#E4D8DD',
      inputBg: '#FFFFFF',
      inputBorder: '#E4D8DD',
      inputFocusBorder: '#9E1B32',
      inputFocusRing: 'rgba(158, 27, 50, 0.18)',
      inputText: '#1A0C12',
      inputPlaceholder: '#A19198',
      labelColor: '#4A3B42',
      linkColor: '#9E1B32',
      linkHoverColor: '#BE123C',
      btnBg: 'linear-gradient(180deg, #3A0916 0%, #1D040B 100%)',
      btnBorder: '#4E0C1E',
      btnGlow: '0 8px 20px rgba(58, 9, 22, 0.35), inset 0 1px 1px rgba(255, 255, 255, 0.2)',
      btnText: '#FFFFFF',
      btnHoverBg: 'linear-gradient(180deg, #480C1C 0%, #26050E 100%)',
      btnActiveBg: 'linear-gradient(180deg, #2D0711 0%, #140207 100%)',
      badgeBg: 'rgba(255, 234, 240, 0.22)',
      badgeBorder: 'rgba(255, 234, 240, 0.38)',
      badgeText: '#FFFFFF'
    }
  },
  'cobalt-blue': {
    id: 'cobalt-blue',
    name: 'Royal Cobalt Blue',
    tagline: 'Midnight Sapphire & Cerulean',
    toastColor: '#4DA3FF',
    cheatCodes: ['blue'],
    water: {
      trough: [0.024, 0.095, 0.265],      // #061844
      midTone: [0.114, 0.388, 0.863],     // #1D63DC
      crest: [0.302, 0.639, 1.0],         // #4DA3FF
      highlight: [0.918, 0.957, 1.0],     // #EAF4FF
      absorption: [2.25, 1.15, 0.35]      // vec3(2.25, 1.15, 0.35)
    },
    dark: {
      pageBg: '#060913',
      cardBg: '#0B1120',
      cardBorder: '#182238',
      inputBg: '#10182B',
      inputBorder: '#1E2B47',
      inputFocusBorder: '#60A5FA',
      inputFocusRing: 'rgba(96, 165, 250, 0.25)',
      inputText: '#FFFFFF',
      inputPlaceholder: '#64748B',
      labelColor: '#CBD5E1',
      linkColor: '#60A5FA',
      linkHoverColor: '#93C5FD',
      btnBg: '#081229',
      btnBorder: '#1D63DC',
      btnGlow: '0 0 20px rgba(29, 99, 220, 0.45), inset 0 1px 1px rgba(255, 255, 255, 0.25)',
      btnText: '#FFFFFF',
      btnHoverBg: '#0E1E40',
      btnActiveBg: '#050B1A',
      badgeBg: 'rgba(235, 244, 255, 0.18)',
      badgeBorder: 'rgba(235, 244, 255, 0.34)',
      badgeText: 'rgba(255, 255, 255, 0.95)'
    },
    light: {
      pageBg: '#EEF2F8',
      cardBg: '#FFFFFF',
      cardBorder: '#DCE3EE',
      inputBg: '#FFFFFF',
      inputBorder: '#DCE3EE',
      inputFocusBorder: '#1D63DC',
      inputFocusRing: 'rgba(29, 99, 220, 0.18)',
      inputText: '#0F172A',
      inputPlaceholder: '#94A3B8',
      labelColor: '#334155',
      linkColor: '#1D63DC',
      linkHoverColor: '#2563EB',
      btnBg: 'linear-gradient(180deg, #0B1E45 0%, #061026 100%)',
      btnBorder: '#163574',
      btnGlow: '0 8px 20px rgba(11, 30, 69, 0.35), inset 0 1px 1px rgba(255, 255, 255, 0.2)',
      btnText: '#FFFFFF',
      btnHoverBg: 'linear-gradient(180deg, #10295C 0%, #081635 100%)',
      btnActiveBg: 'linear-gradient(180deg, #071533 0%, #040B1B 100%)',
      badgeBg: 'rgba(235, 244, 255, 0.22)',
      badgeBorder: 'rgba(235, 244, 255, 0.38)',
      badgeText: '#FFFFFF'
    }
  },
  'imperial-emerald': {
    id: 'imperial-emerald',
    name: 'Imperial Emerald',
    tagline: 'Lush Botanical Jewel Green',
    toastColor: '#34D399',
    cheatCodes: ['green', 'emerald'],
    water: {
      trough: [0.012, 0.122, 0.090],      // #031F17
      midTone: [0.020, 0.588, 0.412],     // #059669
      crest: [0.204, 0.827, 0.600],       // #34D399
      highlight: [0.902, 1.0, 0.965],     // #E6FFF6
      absorption: [2.15, 0.38, 1.25]      // vec3(2.15, 0.38, 1.25)
    },
    dark: {
      pageBg: '#050A08',
      cardBg: '#091310',
      cardBorder: '#152922',
      inputBg: '#0E1C17',
      inputBorder: '#1B352C',
      inputFocusBorder: '#34D399',
      inputFocusRing: 'rgba(52, 211, 153, 0.25)',
      inputText: '#FFFFFF',
      inputPlaceholder: '#637A71',
      labelColor: '#C4DDD4',
      linkColor: '#34D399',
      linkHoverColor: '#6EE7B7',
      btnBg: '#051A13',
      btnBorder: '#059669',
      btnGlow: '0 0 20px rgba(5, 150, 105, 0.45), inset 0 1px 1px rgba(255, 255, 255, 0.25)',
      btnText: '#FFFFFF',
      btnHoverBg: '#0B291F',
      btnActiveBg: '#03120D',
      badgeBg: 'rgba(230, 255, 246, 0.18)',
      badgeBorder: 'rgba(230, 255, 246, 0.34)',
      badgeText: 'rgba(255, 255, 255, 0.95)'
    },
    light: {
      pageBg: '#EDF5F2',
      cardBg: '#FFFFFF',
      cardBorder: '#D6E6DF',
      inputBg: '#FFFFFF',
      inputBorder: '#D6E6DF',
      inputFocusBorder: '#059669',
      inputFocusRing: 'rgba(5, 150, 105, 0.18)',
      inputText: '#0C1C16',
      inputPlaceholder: '#8AA399',
      labelColor: '#30483E',
      linkColor: '#059669',
      linkHoverColor: '#047857',
      btnBg: 'linear-gradient(180deg, #063729 0%, #031D15 100%)',
      btnBorder: '#0A4A38',
      btnGlow: '0 8px 20px rgba(6, 55, 41, 0.35), inset 0 1px 1px rgba(255, 255, 255, 0.2)',
      btnText: '#FFFFFF',
      btnHoverBg: 'linear-gradient(180deg, #0A4534 0%, #05261C 100%)',
      btnActiveBg: 'linear-gradient(180deg, #04271D 0%, #02140E 100%)',
      badgeBg: 'rgba(230, 255, 246, 0.22)',
      badgeBorder: 'rgba(230, 255, 246, 0.38)',
      badgeText: '#FFFFFF'
    }
  }
};
