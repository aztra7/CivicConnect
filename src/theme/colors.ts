export type ColorPalette = {
  background: string;
  surface: string;
  surfaceSoft: string;
  primary: string;
  primarySoft: string;
  text: string;
  textMuted: string;
  border: string;
  danger: string;
};

export const lightColors: ColorPalette = {
  background: '#EEF2FF',
  surface: '#FFFFFF',
  surfaceSoft: '#E5E7EB',
  primary: '#2563EB',
  primarySoft: '#DBEAFE',
  text: '#111827',
  textMuted: '#6B7280',
  border: '#E5E7EB',
  danger: '#EF4444',
};

export const darkColors: ColorPalette = {
  background: '#1F2937',
  surface: '#374151',
  surfaceSoft: '#4B5563',
  primary: '#60A5FA',
  primarySoft: '#1E3A5F',
  text: '#F9FAFB',
  textMuted: '#9CA3AF',
  border: '#4B5563',
  danger: '#F87171',
};

// Default export for backwards compatibility (light)
export const colors = lightColors;
