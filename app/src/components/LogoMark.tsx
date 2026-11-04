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
          backgroundColor: light ? '#F4F1E8' : colors.primary,
        },
      ]}>
      <Text
        style={[
          styles.letter,
          {
            fontSize: Math.round(size * 0.46),
            lineHeight: Math.round(size * 0.52),
            color: light ? colors.primary : colors.onPrimary,
          },
        ]}>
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
    fontWeight: '700',
  },
});
