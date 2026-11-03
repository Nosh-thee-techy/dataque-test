import { StyleSheet, Text, View } from 'react-native';

import { bodyStyle, colors, font, radius } from '../theme';

export function ErrorBanner({ message }: { message?: string | null }) {
  if (!message) return null;
  return (
    <View style={styles.box}>
      <Text style={styles.text}>{message}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  box: {
    backgroundColor: colors.dangerSoft,
    borderRadius: radius.sm,
    padding: 12,
    borderWidth: 1,
    borderColor: '#F0C4BE',
  },
  text: { ...bodyStyle, color: colors.danger, fontSize: font.body },
});
