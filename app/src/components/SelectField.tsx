import { useState } from 'react';
import { FlatList, Modal, Pressable, StyleSheet, Text, View } from 'react-native';

import { bodyStyle, colors, font, headingStyle, radius, tapSize } from '../theme';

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
        onPress={() => setOpen(true)}
        style={[styles.input, error ? styles.inputError : null, disabled && styles.disabled]}>
        <Text style={selected ? styles.value : styles.placeholder}>
          {selected?.name ?? placeholder}
        </Text>
        <Text style={styles.chevron}>▾</Text>
      </Pressable>
      {error ? <Text style={styles.error}>{error}</Text> : null}

      <Modal visible={open} animationType="slide" transparent onRequestClose={() => setOpen(false)}>
        <Pressable style={styles.backdrop} onPress={() => setOpen(false)}>
          <View style={styles.sheet}>
            <View style={styles.handle} />
            <Text style={styles.sheetTitle}>{label}</Text>
            <FlatList
              data={options}
              keyExtractor={(item) => item.id}
              renderItem={({ item }) => {
                const active = item.id === value;
                return (
                  <Pressable
                    style={[styles.option, active && styles.optionOn]}
                    onPress={() => {
                      onChange(item.id);
                      setOpen(false);
                    }}>
                    <Text style={[styles.optionText, active && styles.optionTextOn]}>{item.name}</Text>
                  </Pressable>
                );
              }}
            />
          </View>
        </Pressable>
      </Modal>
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
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(24, 34, 22, 0.6)',
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: colors.card,
    borderTopLeftRadius: radius.xl,
    borderTopRightRadius: radius.xl,
    maxHeight: '70%',
    padding: 16,
    paddingBottom: 28,
  },
  handle: {
    alignSelf: 'center',
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: colors.border,
    marginBottom: 12,
  },
  sheetTitle: { ...headingStyle, fontSize: 18, marginBottom: 8 },
  option: { minHeight: tapSize, justifyContent: 'center', borderRadius: radius.sm, paddingHorizontal: 8 },
  optionOn: { backgroundColor: colors.primarySoft },
  optionText: { ...bodyStyle, fontSize: font.bodyLg },
  optionTextOn: { color: colors.primary, fontWeight: '700' },
});
