import { Platform, type TextStyle, type ViewStyle } from 'react-native';

export const colors = {
  bg: '#F4F1E8',
  bgOuter: '#D7E3D4',
  card: '#FFFFFF',
  sunken: '#EAE5D8',
  text: '#182216',
  muted: '#4D5849',
  primary: '#145C33',
  primaryPressed: '#0D3F22',
  primarySoft: '#E2EFE7',
  gold: '#C98A2C',
  goldSoft: '#FDF5E6',
  danger: '#BA1A1A',
  dangerSoft: '#FCE8E6',
  border: '#D8D2C0',
  inputBorder: '#B8B09C',
  chip: '#EAE5D8',
  sold: '#6B7280',
  warning: '#8A5C10',
  onPrimary: '#FFFFFF',
};

export const space = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 40,
};

export const radius = {
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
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
    web: 'Epilogue, system-ui, sans-serif',
    default: undefined,
  }),
  bodyFamily: Platform.select({
    web: '"Atkinson Hyperlegible", system-ui, sans-serif',
    default: undefined,
  }),
};

export const shadow: ViewStyle = Platform.select({
  web: {
    boxShadow: '0 2px 8px rgba(24, 34, 22, 0.06), 0 1px 2px rgba(24, 34, 22, 0.04)',
  } as ViewStyle,
  default: {
    shadowColor: '#182216',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 2,
  },
})!;

export const fabShadow: ViewStyle = Platform.select({
  web: {
    boxShadow: '0 4px 16px rgba(20, 92, 51, 0.22), 0 2px 4px rgba(24, 34, 22, 0.08)',
  } as ViewStyle,
  default: {
    shadowColor: '#145C33',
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
