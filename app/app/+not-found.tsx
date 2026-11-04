import { Stack, useRouter } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { colors, font } from '@/src/theme';

export default function NotFoundScreen() {
  const router = useRouter();
  return (
    <>
      <Stack.Screen options={{ title: 'Not found' }} />
      <View style={styles.container}>
        <Text style={styles.title}>This screen does not exist.</Text>
        <Pressable onPress={() => router.replace('/')} style={styles.link}>
          <Text style={styles.linkText}>Go to inventory</Text>
        </Pressable>
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 20, backgroundColor: colors.bg },
  title: { fontSize: 18, fontWeight: '700', color: colors.text },
  link: { marginTop: 16, paddingVertical: 12 },
  linkText: { fontSize: font.body, color: colors.accent, fontWeight: '700' },
});
