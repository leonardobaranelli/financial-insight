import { useEffect, useState } from 'react';

export type ThemeColors = {
  bg: string;
  surface: string;
  text: string;
  muted: string;
  primary: string;
  accent: string;
  danger: string;
  border: string;
};

export const presets = {
  papel: {
    bg: '#f3efe6',
    surface: '#fffdf8',
    text: '#1e1a16',
    muted: '#6d655c',
    primary: '#0f5c57',
    accent: '#c4a574',
    danger: '#9a3412',
    border: '#e4dccf',
  },
  tinta: {
    bg: '#14171c',
    surface: '#1e242c',
    text: '#f4f1ea',
    muted: '#a8b0ba',
    primary: '#7dcec6',
    accent: '#e2b657',
    danger: '#f0a48a',
    border: '#313b48',
  },
  rio: {
    bg: '#eef3f7',
    surface: '#ffffff',
    text: '#12202b',
    muted: '#5c6f7e',
    primary: '#155e96',
    accent: '#7aa2c4',
    danger: '#a33b2b',
    border: '#d5e0e8',
  },
  terra: {
    bg: '#f6efe8',
    surface: '#fffaf6',
    text: '#2a160f',
    muted: '#7a5b4d',
    primary: '#a8431f',
    accent: '#d7a07a',
    danger: '#7f1d1d',
    border: '#ead9cc',
  },
} as const satisfies Record<string, ThemeColors>;

export type PresetName = keyof typeof presets;

const STORAGE_KEY = 'fi-theme';
const HEX = /^#[0-9a-fA-F]{6}$/;

export function readableOn(hex: string): string {
  const value = hex.replace('#', '');
  const red = Number.parseInt(value.slice(0, 2), 16);
  const green = Number.parseInt(value.slice(2, 4), 16);
  const blue = Number.parseInt(value.slice(4, 6), 16);
  const light = (red * 299 + green * 587 + blue * 114) / 1000 > 150;
  return light ? '#1c1915' : '#ffffff';
}

export function applyTheme(colors: ThemeColors): void {
  const root = document.documentElement;
  const entries: Array<[keyof ThemeColors, string]> = [
    ['bg', '--bg'],
    ['surface', '--surface'],
    ['text', '--text'],
    ['muted', '--muted'],
    ['primary', '--primary'],
    ['accent', '--accent'],
    ['danger', '--danger'],
    ['border', '--border'],
  ];

  for (const [key, variable] of entries) {
    root.style.setProperty(variable, colors[key]);
  }
  root.style.setProperty('--on-primary', readableOn(colors.primary));
  const bg = colors.bg.replace('#', '');
  const red = Number.parseInt(bg.slice(0, 2), 16);
  const green = Number.parseInt(bg.slice(2, 4), 16);
  const blue = Number.parseInt(bg.slice(4, 6), 16);
  root.style.colorScheme = (red * 299 + green * 587 + blue * 114) / 1000 > 150 ? 'light' : 'dark';
}

function loadTheme(): ThemeColors {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return presets.papel;
    const parsed = JSON.parse(raw) as Partial<ThemeColors>;
    const next = { ...presets.papel };
    for (const key of Object.keys(next) as Array<keyof ThemeColors>) {
      const value = parsed[key];
      if (typeof value === 'string' && HEX.test(value)) next[key] = value;
    }
    return next;
  } catch {
    return presets.papel;
  }
}

export function useTheme() {
  const [colors, setColors] = useState<ThemeColors>(loadTheme);

  useEffect(() => {
    applyTheme(colors);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(colors));
  }, [colors]);

  return {
    colors,
    setColor(key: keyof ThemeColors, value: string) {
      if (!HEX.test(value)) return;
      setColors((current) => ({ ...current, [key]: value }));
    },
    applyPreset(name: PresetName) {
      setColors(presets[name]);
    },
    reset() {
      setColors(presets.papel);
    },
  };
}
