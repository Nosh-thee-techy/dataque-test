import { Stack } from 'expo-router';

import { colors } from '@/src/theme';

export default function AppLayout() {
  return (
    <Stack screenOptions={{ headerTintColor: colors.primary }}>
      <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
      <Stack.Screen name="inventory/new" options={{ title: 'Add inventory' }} />
      <Stack.Screen name="inventory/[id]" options={{ title: 'Inventory item' }} />
    </Stack>
  );
}
