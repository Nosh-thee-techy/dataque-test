import { StyleSheet, Text, View } from 'react-native';

import { colors, font, radius } from '../theme';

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
    backgroundColor: '#FCE8E6',
    borderRadius: radius,
    padding: 12,
  },
  text: { color: colors.danger, fontSize: font.body },
});
