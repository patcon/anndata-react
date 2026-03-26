export interface Theme {
  bg: string
  border: string
  text: string
  textSecondary: string
  buttonBg: string
  buttonBorder: string
  canvasBg: string
  gridPrimary: string
  gridSecondary: string
}

export const DARK_THEME: Theme = {
  bg: '#16171d',
  border: '#2e303a',
  text: '#f3f4f6',
  textSecondary: '#9ca3af',
  buttonBg: '#3b3d4a',
  buttonBorder: '#4b4d5a',
  canvasBg: '#16171d',
  gridPrimary: '#2e303a',
  gridSecondary: '#232530',
}

export const LIGHT_THEME: Theme = {
  bg: '#ffffff',
  border: '#e5e7eb',
  text: '#111827',
  textSecondary: '#6b7280',
  buttonBg: '#f3f4f6',
  buttonBorder: '#d1d5db',
  canvasBg: '#e8eaf0',
  gridPrimary: '#9ca3af',
  gridSecondary: '#b0b7c0',
}

export function getTheme(darkMode: boolean): Theme {
  return darkMode ? DARK_THEME : LIGHT_THEME
}
