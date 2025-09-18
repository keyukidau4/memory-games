import type { Color } from '../types/games';

/**
 * Color palette for the Color Sequence game
 * Includes accessibility-friendly colors with good contrast ratios
 */
export const COLOR_PALETTE: Color[] = [
  {
    id: 'red',
    name: 'Red',
    hex: '#ef4444',
    rgb: { r: 239, g: 68, b: 68 }
  },
  {
    id: 'blue',
    name: 'Blue',
    hex: '#3b82f6',
    rgb: { r: 59, g: 130, b: 246 }
  },
  {
    id: 'green',
    name: 'Green',
    hex: '#22c55e',
    rgb: { r: 34, g: 197, b: 94 }
  },
  {
    id: 'yellow',
    name: 'Yellow',
    hex: '#eab308',
    rgb: { r: 234, g: 179, b: 8 }
  },
  {
    id: 'purple',
    name: 'Purple',
    hex: '#a855f7',
    rgb: { r: 168, g: 85, b: 247 }
  },
  {
    id: 'orange',
    name: 'Orange',
    hex: '#f97316',
    rgb: { r: 249, g: 115, b: 22 }
  },
  {
    id: 'pink',
    name: 'Pink',
    hex: '#ec4899',
    rgb: { r: 236, g: 72, b: 153 }
  },
  {
    id: 'teal',
    name: 'Teal',
    hex: '#14b8a6',
    rgb: { r: 20, g: 184, b: 166 }
  },
  {
    id: 'indigo',
    name: 'Indigo',
    hex: '#6366f1',
    rgb: { r: 99, g: 102, b: 241 }
  }
];

/**
 * High contrast color palette for accessibility
 */
export const HIGH_CONTRAST_PALETTE: Color[] = [
  {
    id: 'black',
    name: 'Black',
    hex: '#000000',
    rgb: { r: 0, g: 0, b: 0 }
  },
  {
    id: 'white',
    name: 'White',
    hex: '#ffffff',
    rgb: { r: 255, g: 255, b: 255 }
  },
  {
    id: 'red',
    name: 'Red',
    hex: '#dc2626',
    rgb: { r: 220, g: 38, b: 38 }
  },
  {
    id: 'blue',
    name: 'Blue',
    hex: '#1d4ed8',
    rgb: { r: 29, g: 78, b: 216 }
  },
  {
    id: 'green',
    name: 'Green',
    hex: '#16a34a',
    rgb: { r: 22, g: 163, b: 74 }
  },
  {
    id: 'yellow',
    name: 'Yellow',
    hex: '#ca8a04',
    rgb: { r: 202, g: 138, b: 4 }
  }
];

/**
 * Get a subset of colors for different difficulty levels
 */
export const getColorsForLevel = (level: number, useHighContrast = false): Color[] => {
  const palette = useHighContrast ? HIGH_CONTRAST_PALETTE : COLOR_PALETTE;
  const baseColors = Math.min(3 + Math.floor(level / 2), palette.length);
  return palette.slice(0, baseColors);
};

/**
 * Get a random color from the palette
 */
export const getRandomColor = (availableColors: Color[]): Color => {
  const randomIndex = Math.floor(Math.random() * availableColors.length);
  return availableColors[randomIndex];
};

/**
 * Calculate luminance for accessibility calculations
 */
export const getLuminance = (r: number, g: number, b: number): number => {
  const [rs, gs, bs] = [r, g, b].map(c => {
    c = c / 255;
    return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * rs + 0.7152 * gs + 0.0722 * bs;
};

/**
 * Calculate contrast ratio between two colors
 */
export const getContrastRatio = (
  color1: { r: number; g: number; b: number }, 
  color2: { r: number; g: number; b: number }
): number => {
  const lum1 = getLuminance(color1.r, color1.g, color1.b);
  const lum2 = getLuminance(color2.r, color2.g, color2.b);
  const brightest = Math.max(lum1, lum2);
  const darkest = Math.min(lum1, lum2);
  return (brightest + 0.05) / (darkest + 0.05);
};

/**
 * Check if a color combination meets WCAG accessibility standards
 */
export const meetsAccessibilityStandards = (
  backgroundColor: { r: number; g: number; b: number },
  textColor: { r: number; g: number; b: number },
  level: 'AA' | 'AAA' = 'AA'
): boolean => {
  const contrastRatio = getContrastRatio(backgroundColor, textColor);
  return level === 'AA' ? contrastRatio >= 4.5 : contrastRatio >= 7;
};

/**
 * Get the best text color (black or white) for a given background color
 */
export const getBestTextColor = (backgroundColor: { r: number; g: number; b: number }): string => {
  const whiteColor = { r: 255, g: 255, b: 255 };
  const blackColor = { r: 0, g: 0, b: 0 };
  
  const whiteContrast = getContrastRatio(backgroundColor, whiteColor);
  const blackContrast = getContrastRatio(backgroundColor, blackColor);
  
  return whiteContrast > blackContrast ? '#ffffff' : '#000000';
};