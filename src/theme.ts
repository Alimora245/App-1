export interface Palette {
  scheme: 'light' | 'dark';
  bg: string;
  card: string;
  input: string;
  text: string;
  muted: string;
  faint: string;
  border: string;
  primary: string;
  onPrimary: string;
  primarySoft: string;
  danger: string;
  dangerSoft: string;
  warn: string;
  warnSoft: string;
  done: string;
  doneSoft: string;
  neutralSoft: string;
  backdrop: string;
}

export const light: Palette = {
  scheme: 'light',
  bg: '#F6F4EF',
  card: '#FFFFFF',
  input: '#FBFAF7',
  text: '#1F2A2E',
  muted: '#6B7679',
  faint: '#A3A9AA',
  border: '#E4E0D7',
  primary: '#2E7D6B',
  onPrimary: '#FFFFFF',
  primarySoft: '#E3F1EC',
  danger: '#C62828',
  dangerSoft: '#FDECEA',
  warn: '#B26A00',
  warnSoft: '#FFF4E0',
  done: '#2E7D32',
  doneSoft: '#E8F5E9',
  neutralSoft: '#EFEDE7',
  backdrop: 'rgba(0,0,0,0.35)',
};

export const dark: Palette = {
  scheme: 'dark',
  bg: '#101615',
  card: '#1A2221',
  input: '#141B1A',
  text: '#E8EEEC',
  muted: '#9AA6A3',
  faint: '#5E6B68',
  border: '#2A3533',
  primary: '#5CC0A6',
  onPrimary: '#0B1513',
  primarySoft: '#1D3530',
  danger: '#EF6B6B',
  dangerSoft: '#3A1E1E',
  warn: '#F0B45A',
  warnSoft: '#3A2D16',
  done: '#7BCB80',
  doneSoft: '#1C3120',
  neutralSoft: '#26302E',
  backdrop: 'rgba(0,0,0,0.6)',
};

export const radius = { sm: 8, md: 14, lg: 20 };
export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24 };

export const MEMBER_COLORS = ['#2E7D6B', '#C2185B', '#1565C0', '#EF6C00', '#6A1B9A', '#00838F', '#5D4037', '#558B2F'];
export const CARE_COLOR = '#8D6E63';
