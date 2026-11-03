import { StyleSheet, Text, View } from 'react-native';

import { colors, font, headingStyle } from '../theme';

type Props = { size?: number; light?: boolean };

export function LogoMark({ size = 44, light }: Props) {
  const radius = Math.round(size * 0.28);
  return (
    <View
      accessibilityRole="image"
      accessibilityLabel="Shamba Co-op"
      style={[
        styles.mark,
        {
          width: size,
          height: size,
          borderRadius: radius,
          backgroundColor: light ? 'rgba(255,255,255,0.14)' : colors.primary,
          borderWidth: light ? 1 : 0,
          borderColor: 'rgba(255,255,255,0.35)',
        },
      ]}>
      <Text style={[styles.letter, { fontSize: Math.round(size * 0.46), lineHeight: Math.round(size * 0.52) }]}>
        S
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  mark: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  letter: {
    ...headingStyle,
    fontFamily: font.headingFamily,
    color: colors.onPrimary,
    fontWeight: '700',
  },
});
