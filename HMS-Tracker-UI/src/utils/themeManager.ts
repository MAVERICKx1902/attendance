// @ts-nocheck
import { ColorThemeMode } from '../types/opticalTheme';

export type ColorThemeId = 'wine-red' | 'cobalt-blue' | 'imperial-emerald';

export interface ThemePaletteDefinition {
  id: ColorThemeId;
  alias: 'red' | 'blue' | 'green';
  name: string;
  tagline: string;
  hex: string;
  accentLight: string;
  accentDark: string;
  bgDark: string;
  cardDark: string;
  cardBorderDark: string;
  inputDark: string;
  inputBorderDark: string;
  bgLight: string;
  cardLight: string;
  cardBorderLight: string;
  heroGradientDark: string;
  heroGradientLight: string;
  pillGradient: string;
  loaderGradient: string;
  badgeBgDark: string;
  badgeBorderDark: string;
  badgeTextDark: string;
  badgeBgLight: string;
  badgeBorderLight: string;
  badgeTextLight: string;
  subtleBgDark: string;
  subtleBgLight: string;
}

export const THEME_PALETTES: Record<ColorThemeId, ThemePaletteDefinition> = {
  'wine-red': {
    id: 'wine-red',
    alias: 'red',
    name: 'Velvet Wine Red',
    tagline: 'Deep Bordeaux & Ruby Crimson',
    hex: '#be123c',
    accentLight: '#f43f5e',
    accentDark: '#16050a',
    bgDark: '#080608',
    cardDark: '#0f0a0d',
    cardBorderDark: '#23181e',
    inputDark: '#160f13',
    inputBorderDark: '#2b1d24',
    bgLight: '#f3eef0',
    cardLight: '#ffffff',
    cardBorderLight: '#e4d8dd',
    heroGradientDark: 'linear-gradient(135deg, #1f050b 0%, #4c0918 45%, #9e1b32 80%, #be123c 100%)',
    heroGradientLight: 'linear-gradient(135deg, #480c1c 0%, #720e22 45%, #be123c 80%, #e11d48 100%)',
    pillGradient: 'linear-gradient(135deg, #f43f5e 0%, #e11d48 55%, #be123c 100%)',
    loaderGradient: 'linear-gradient(90deg, #be123c 0%, #f43f5e 100%)',
    badgeBgDark: 'rgba(250, 71, 107, 0.18)',
    badgeBorderDark: 'rgba(250, 71, 107, 0.35)',
    badgeTextDark: '#fda4af',
    badgeBgLight: 'rgba(190, 18, 60, 0.12)',
    badgeBorderLight: 'rgba(190, 18, 60, 0.25)',
    badgeTextLight: '#9e1b32',
    subtleBgDark: 'rgba(190, 18, 60, 0.14)',
    subtleBgLight: 'rgba(190, 18, 60, 0.08)'
  },
  'cobalt-blue': {
    id: 'cobalt-blue',
    alias: 'blue',
    name: 'Royal Cobalt Blue',
    tagline: 'Midnight Sapphire & Cerulean',
    hex: '#1d63dc',
    accentLight: '#3b82f6',
    accentDark: '#081229',
    bgDark: '#0b0f19',
    cardDark: '#111726',
    cardBorderDark: '#1e293b',
    inputDark: '#10182b',
    inputBorderDark: '#1e2b47',
    bgLight: '#e8edf5',
    cardLight: '#ffffff',
    cardBorderLight: '#dce3ee',
    heroGradientDark: 'linear-gradient(135deg, #03091e 0%, #09226e 45%, #1e46c7 80%, #2563eb 100%)',
    heroGradientLight: 'linear-gradient(135deg, #0b1e45 0%, #163574 45%, #2563eb 80%, #3b82f6 100%)',
    pillGradient: 'linear-gradient(135deg, #3b82f6 0%, #2563eb 55%, #1d4ed8 100%)',
    loaderGradient: 'linear-gradient(90deg, #1d63dc 0%, #3b82f6 100%)',
    badgeBgDark: 'rgba(59, 130, 246, 0.18)',
    badgeBorderDark: 'rgba(59, 130, 246, 0.35)',
    badgeTextDark: '#93c5fd',
    badgeBgLight: 'rgba(29, 99, 220, 0.12)',
    badgeBorderLight: 'rgba(29, 99, 220, 0.25)',
    badgeTextLight: '#1d4ed8',
    subtleBgDark: 'rgba(29, 99, 220, 0.14)',
    subtleBgLight: 'rgba(29, 99, 220, 0.08)'
  },
  'imperial-emerald': {
    id: 'imperial-emerald',
    alias: 'green',
    name: 'Imperial Emerald',
    tagline: 'Lush Botanical Jewel Green',
    hex: '#059669',
    accentLight: '#10b981',
    accentDark: '#03140e',
    bgDark: '#050a08',
    cardDark: '#091310',
    cardBorderDark: '#152922',
    inputDark: '#0e1c17',
    inputBorderDark: '#1b352c',
    bgLight: '#edf5f2',
    cardLight: '#ffffff',
    cardBorderLight: '#d6e6df',
    heroGradientDark: 'linear-gradient(135deg, #021a12 0%, #064e3b 45%, #059669 80%, #10b981 100%)',
    heroGradientLight: 'linear-gradient(135deg, #04271d 0%, #0a4a38 45%, #059669 80%, #10b981 100%)',
    pillGradient: 'linear-gradient(135deg, #10b981 0%, #059669 55%, #047857 100%)',
    loaderGradient: 'linear-gradient(90deg, #059669 0%, #10b981 100%)',
    badgeBgDark: 'rgba(16, 185, 129, 0.18)',
    badgeBorderDark: 'rgba(16, 185, 129, 0.35)',
    badgeTextDark: '#6ee7b7',
    badgeBgLight: 'rgba(5, 150, 105, 0.12)',
    badgeBorderLight: 'rgba(5, 150, 105, 0.25)',
    badgeTextLight: '#047857',
    subtleBgDark: 'rgba(5, 150, 105, 0.14)',
    subtleBgLight: 'rgba(5, 150, 105, 0.08)'
  }
};

export const COLOR_THEME_STORAGE_KEY = 'attendo-color-theme';
export const MODE_THEME_STORAGE_KEY = 'app-theme';

export function normalizeThemeId(id?: string | null): ColorThemeId {
  if (!id) return 'cobalt-blue';
  const clean = String(id).toLowerCase().trim();
  if (clean === 'red' || clean === 'wine-red' || clean === 'velvet') return 'wine-red';
  if (clean === 'blue' || clean === 'cobalt-blue' || clean === 'sapphire') return 'cobalt-blue';
  if (clean === 'green' || clean === 'imperial-emerald' || clean === 'emerald') return 'imperial-emerald';
  return 'cobalt-blue';
}

export function getCurrentColorTheme(): ColorThemeId {
  if (typeof window === 'undefined') return 'cobalt-blue';
  const stored = localStorage.getItem(COLOR_THEME_STORAGE_KEY) || localStorage.getItem('app-color-theme');
  return normalizeThemeId(stored);
}

export function getCurrentMode(): 'dark' | 'light' {
  if (typeof window === 'undefined') return 'light';
  const stored = localStorage.getItem(MODE_THEME_STORAGE_KEY);
  if (stored === 'dark' || stored === 'light') return stored;
  return window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

function hexToRgb(hex: string): [number, number, number] {
  let c = hex.replace('#', '');
  if (c.length === 3) c = c.split('').map(x => x + x).join('');
  const num = parseInt(c, 16);
  return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
}

export function applyThemeCSS(themeId?: ColorThemeId, isDarkParam?: boolean) {
  if (typeof document === 'undefined') return;

  const currentId = themeId ? normalizeThemeId(themeId) : getCurrentColorTheme();
  const palette = THEME_PALETTES[currentId] || THEME_PALETTES['cobalt-blue'];
  const root = document.documentElement;

  const isDark = typeof isDarkParam === 'boolean'
    ? isDarkParam
    : (root.classList.contains('dark') || getCurrentMode() === 'dark');

  const [r, g, b] = hexToRgb(palette.hex);

  // Global CSS Custom Properties
  root.style.setProperty('--theme-accent-primary', palette.hex);
  root.style.setProperty('--theme-accent-light', palette.accentLight);
  root.style.setProperty('--theme-accent-dark', palette.accentDark);
  root.style.setProperty('--theme-accent-rgb', `${r}, ${g}, ${b}`);
  root.style.setProperty('--theme-accent-glow', `rgba(${r}, ${g}, ${b}, 0.45)`);
  root.style.setProperty('--theme-accent-glow-subtle', `rgba(${r}, ${g}, ${b}, 0.18)`);

  root.style.setProperty(
    '--theme-hero-gradient',
    isDark ? palette.heroGradientDark : palette.heroGradientLight
  );
  root.style.setProperty('--theme-pill-gradient', palette.pillGradient);
  root.style.setProperty('--theme-loader-gradient', palette.loaderGradient);

  // Badge styles
  root.style.setProperty('--theme-badge-bg', isDark ? palette.badgeBgDark : palette.badgeBgLight);
  root.style.setProperty('--theme-badge-border', isDark ? palette.badgeBorderDark : palette.badgeBorderLight);
  root.style.setProperty('--theme-badge-text', isDark ? palette.badgeTextDark : palette.badgeTextLight);
  root.style.setProperty('--theme-subtle-bg', isDark ? palette.subtleBgDark : palette.subtleBgLight);

  // Keep compatibility with ModernLiquidLoginForm CSS vars
  root.style.setProperty('--accent-primary', palette.hex);
  root.style.setProperty('--accent-light', palette.accentLight);
  root.style.setProperty('--accent-dark', palette.accentDark);
  root.style.setProperty('--accent-glow', `rgba(${r}, ${g}, ${b}, 0.42)`);
  root.style.setProperty('--accent-border', `rgba(${r}, ${g}, ${b}, 0.55)`);
  root.style.setProperty('--accent-rgb', `${r}, ${g}, ${b}`);
  root.style.setProperty('--bg-dark', palette.bgDark);
  root.style.setProperty('--card-dark', palette.cardDark);
  root.style.setProperty('--card-border-dark', palette.cardBorderDark);
  root.style.setProperty('--bg-light', palette.bgLight);
  root.style.setProperty('--card-light', palette.cardLight);
  root.style.setProperty('--card-border-light', palette.cardBorderLight);

  // Store active theme id in dataset for CSS selector hooks
  root.dataset.colorTheme = currentId;
}

export function setColorTheme(themeInput: ColorThemeId | 'red' | 'blue' | 'green') {
  if (typeof window === 'undefined') return;
  const normalized = normalizeThemeId(themeInput);
  localStorage.setItem(COLOR_THEME_STORAGE_KEY, normalized);
  localStorage.setItem('app-color-theme', normalized);

  applyThemeCSS(normalized);

  // Dispatch custom event for real-time listener updates
  window.dispatchEvent(
    new CustomEvent('app-theme-changed', {
      detail: {
        colorTheme: normalized,
        alias: THEME_PALETTES[normalized].alias,
        palette: THEME_PALETTES[normalized]
      }
    })
  );
}

export function initThemeOnBoot() {
  if (typeof window === 'undefined') return;
  const color = getCurrentColorTheme();
  const mode = getCurrentMode();
  if (mode === 'dark') {
    document.documentElement.classList.add('dark');
  } else {
    document.documentElement.classList.remove('dark');
  }
  applyThemeCSS(color, mode === 'dark');
}
