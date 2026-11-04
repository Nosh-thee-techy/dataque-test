import { Stack } from 'expo-router';

import { AppChrome } from '@/src/components/DesktopNav';
import { useWideLayout } from '@/src/layout/useWideLayout';
import { colors } from '@/src/theme';

export default function AppLayout() {
  const wide = useWideLayout();
  return (
    <AppChrome>
      <Stack
        screenOptions={{
          headerTintColor: colors.text,
          headerStyle: { backgroundColor: colors.bg },
          headerShadowVisible: false,
          contentStyle: { backgroundColor: colors.bg },
        }}>
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="inventory/new" options={{ title: 'Add harvest', headerShown: !wide }} />
        <Stack.Screen name="inventory/[id]" options={{ title: 'Harvest lot', headerShown: !wide }} />
      </Stack>
    </AppChrome>
  );
}
