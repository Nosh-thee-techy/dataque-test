import { Platform, useWindowDimensions } from 'react-native';

export const WIDE_BREAKPOINT = 880;

export function useWideLayout() {
  const { width } = useWindowDimensions();
  return Platform.OS === 'web' && width >= WIDE_BREAKPOINT;
}
