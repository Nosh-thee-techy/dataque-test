import { Platform, type TextStyle, type ViewStyle } from 'react-native';

export const colors = {
  bg: '#F4F6FB',
  bgOuter: '#E8ECF4',
  card: '#FFFFFF',
  sunken: '#F3F4F8',
  text: '#111827',
  muted: '#6B7280',
  primary: '#111827',
  primaryPressed: '#000000',
  primarySoft: '#E8F6EE',
  accent: '#1B7A4A',
  gold: '#C98A2C',
  goldSoft: '#F8F1D8',
  lavender: '#EEE8FF',
  mint: '#E7F6EC',
  danger: '#BA1A1A',
  dangerSoft: '#FCE8E6',
  border: '#E6E8EE',
  inputBorder: '#D5D8E0',
  chip: '#EEF0F5',
  sold: '#6B7280',
  warning: '#8A5C10',
  onPrimary: '#FFFFFF',
  sidebar: '#111111',
  sidebarMuted: '#8A8A8A',
};

export const space = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 40,
};

export const radius = {
  sm: 10,
  md: 14,
  lg: 20,
  xl: 28,
  full: 999,
};

export const tapSize = 52;

export const font = {
  title: 28,
  heading: 22,
  body: 16,
  bodyLg: 18,
  small: 13,
  headingFamily: Platform.select({
    web: '"Plus Jakarta Sans", system-ui, sans-serif',
    default: undefined,
  }),
  bodyFamily: Platform.select({
    web: '"DM Sans", system-ui, sans-serif',
    default: undefined,
  }),
};

export const shadow: ViewStyle = Platform.select({
  web: {
    boxShadow: '0 10px 30px rgba(17, 24, 39, 0.04), 0 1px 2px rgba(17, 24, 39, 0.03)',
  } as ViewStyle,
  default: {
    shadowColor: '#111827',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.06,
    shadowRadius: 16,
    elevation: 2,
  },
})!;

export const fabShadow: ViewStyle = Platform.select({
  web: {
    boxShadow: '0 8px 20px rgba(17, 24, 39, 0.22)',
  } as ViewStyle,
  default: {
    shadowColor: '#111827',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.24,
    shadowRadius: 12,
    elevation: 6,
  },
})!;

export const headingStyle: TextStyle = {
  fontFamily: font.headingFamily,
  color: colors.text,
  fontWeight: '700',
};

export const bodyStyle: TextStyle = {
  fontFamily: font.bodyFamily,
  color: colors.text,
};
