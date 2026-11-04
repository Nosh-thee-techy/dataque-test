import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { bodyStyle, colors, font, radius, tapSize } from '../theme';

type Option = { id: string; name: string };

type Props = {
  label: string;
  value?: string;
  options: Option[];
  placeholder?: string;
  error?: string;
  disabled?: boolean;
  onChange: (id: string) => void;
};

export function SelectField({
  label,
  value,
  options,
  placeholder = 'Select',
  error,
  disabled,
  onChange,
}: Props) {
  const [open, setOpen] = useState(false);
  const selected = options.find((o) => o.id === value);

  return (
    <View style={styles.wrap}>
      <Text style={styles.label}>{label}</Text>
      <Pressable
        disabled={disabled}
        onPress={() => setOpen((current) => !current)}
        style={[styles.input, error ? styles.inputError : null, disabled ? styles.disabled : null]}>
        <Text style={selected ? styles.value : styles.placeholder}>
          {selected?.name ?? placeholder}
        </Text>
        <Text style={styles.chevron}>{open ? '▴' : '▾'}</Text>
      </Pressable>
      {error ? <Text style={styles.error}>{error}</Text> : null}
      {open && !disabled
        ? options.map((option) => {
            const active = option.id === value;
            return (
              <Pressable
                key={option.id || 'empty'}
                style={[styles.option, active ? styles.optionOn : null]}
                onPress={() => {
                  onChange(option.id);
                  setOpen(false);
                }}>
                <Text style={[styles.optionText, active ? styles.optionTextOn : null]}>{option.name}</Text>
              </Pressable>
            );
          })
        : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: 8 },
  label: {
    ...bodyStyle,
    fontSize: 13,
    color: colors.muted,
    fontWeight: '600',
    letterSpacing: 0.2,
  },
  input: {
    minHeight: tapSize,
    borderWidth: 2,
    borderColor: 'transparent',
    backgroundColor: colors.sunken,
    borderRadius: radius.md,
    paddingHorizontal: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  inputError: { borderColor: colors.danger },
  disabled: { opacity: 0.5 },
  value: { ...bodyStyle, fontSize: font.bodyLg, color: colors.text, flex: 1 },
  placeholder: { ...bodyStyle, fontSize: font.bodyLg, color: colors.muted, flex: 1 },
  chevron: { color: colors.muted, fontSize: 16 },
  error: { ...bodyStyle, color: colors.danger, fontSize: font.small },
  option: {
    minHeight: tapSize,
    justifyContent: 'center',
    borderRadius: radius.sm,
    paddingHorizontal: 14,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
  },
  optionOn: { backgroundColor: colors.mint, borderColor: colors.mint },
  optionText: { ...bodyStyle, fontSize: font.bodyLg },
  optionTextOn: { color: colors.accent, fontWeight: '700' },
});
