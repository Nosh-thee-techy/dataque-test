import { Stack } from 'expo-router';

import { colors } from '@/src/theme';

export default function AppLayout() {
  return (
    <Stack
      screenOptions={{
        headerTintColor: colors.primary,
        headerStyle: { backgroundColor: colors.bg },
        headerShadowVisible: false,
        contentStyle: { backgroundColor: colors.bg },
      }}>
      <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
      <Stack.Screen name="inventory/new" options={{ title: 'Add harvest' }} />
      <Stack.Screen name="inventory/[id]" options={{ title: 'Harvest lot' }} />
    </Stack>
  );
}
