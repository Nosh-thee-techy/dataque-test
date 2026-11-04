import { ActivityIndicator, Pressable, StyleSheet, Text } from 'react-native';

import { bodyStyle, colors, font, radius, tapSize } from '../theme';

type Props = {
  label: string;
  onPress: () => void;
  loading?: boolean;
  disabled?: boolean;
  variant?: 'primary' | 'danger' | 'ghost';
};

export function PrimaryButton({
  label,
  onPress,
  loading,
  disabled,
  variant = 'primary',
}: Props) {
  const isDisabled = disabled || loading;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: isDisabled, busy: !!loading }}
      disabled={isDisabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.base,
        variant === 'primary' ? styles.primary : null,
        variant === 'danger' ? styles.danger : null,
        variant === 'ghost' ? styles.ghost : null,
        pressed && !isDisabled && variant === 'primary' ? styles.pressed : null,
        pressed && !isDisabled && variant !== 'primary' ? styles.pressedFade : null,
        isDisabled ? styles.disabled : null,
      ]}>
      {loading ? (
        <ActivityIndicator color={variant === 'ghost' ? colors.text : colors.onPrimary} />
      ) : (
        <Text style={[styles.text, variant === 'ghost' ? styles.ghostText : null]}>{label}</Text>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    minHeight: tapSize,
    borderRadius: radius.full,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 20,
  },
  primary: { backgroundColor: colors.primary },
  danger: { backgroundColor: colors.danger },
  ghost: { backgroundColor: 'transparent', borderWidth: 1, borderColor: colors.border },
  pressed: { backgroundColor: colors.primaryPressed },
  pressedFade: { opacity: 0.85 },
  disabled: { opacity: 0.55 },
  text: { ...bodyStyle, color: colors.onPrimary, fontSize: font.body, fontWeight: '700' },
  ghostText: { color: colors.text },
});
