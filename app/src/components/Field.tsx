import { forwardRef, useState, type ElementRef, type ReactNode } from 'react';
import { StyleSheet, Text, TextInput, type TextInputProps, View } from 'react-native';

import { bodyStyle, colors, font, radius, tapSize } from '../theme';

export type FieldInputRef = ElementRef<typeof TextInput>;

type Props = TextInputProps & {
  label: string;
  error?: string;
  rightSlot?: ReactNode;
  kind?: 'text' | 'date';
};

export const Field = forwardRef<FieldInputRef, Props>(function Field(
  { label, error, style, onFocus, onBlur, rightSlot, kind: _kind = 'text', ...rest },
  ref,
) {
  const [focused, setFocused] = useState(false);

  return (
    <View style={styles.wrap}>
      <Text style={styles.label}>{label}</Text>
      <View style={[styles.box, focused ? styles.boxFocused : null, error ? styles.boxError : null]}>
        <TextInput
          ref={ref}
          placeholderTextColor={colors.muted}
          {...rest}
          style={[styles.input, rightSlot ? styles.inputWithSlot : null, style]}
          onFocus={(event) => {
            setFocused(true);
            onFocus?.(event);
          }}
          onBlur={(event) => {
            setFocused(false);
            onBlur?.(event);
          }}
        />
        {rightSlot}
      </View>
      {error ? <Text style={styles.error}>{error}</Text> : null}
    </View>
  );
});

const styles = StyleSheet.create({
  wrap: { gap: 8 },
  label: {
    ...bodyStyle,
    fontSize: 13,
    color: colors.muted,
    fontWeight: '600',
    letterSpacing: 0.2,
  },
  box: {
    minHeight: tapSize,
    borderWidth: 2,
    borderColor: 'transparent',
    backgroundColor: colors.sunken,
    borderRadius: radius.md,
    paddingHorizontal: 4,
    flexDirection: 'row',
    alignItems: 'center',
  },
  boxFocused: {
    borderColor: colors.accent,
    backgroundColor: colors.card,
  },
  boxError: { borderColor: colors.danger, backgroundColor: colors.card },
  input: {
    ...bodyStyle,
    flex: 1,
    minHeight: tapSize - 4,
    paddingHorizontal: 12,
    fontSize: 17,
    color: colors.text,
  },
  inputWithSlot: { paddingRight: 4 },
  error: { ...bodyStyle, color: colors.danger, fontSize: font.small },
});
