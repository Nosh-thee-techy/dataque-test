import { Tabs } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';

import { useWideLayout } from '@/src/layout/useWideLayout';
import { bodyStyle, colors } from '@/src/theme';

function TabIcon({ glyph, label, focused }: { glyph: string; label: string; focused: boolean }) {
  return (
    <View style={styles.tab}>
      <Text style={[styles.glyph, focused && styles.glyphOn]}>{glyph}</Text>
      <Text style={[styles.label, focused && styles.labelOn]}>{label}</Text>
    </View>
  );
}

export default function TabsLayout() {
  const wide = useWideLayout();

  return (
    <Tabs
      tabBar={wide ? () => null : undefined}
      screenOptions={{
        headerShown: false,
        tabBarShowLabel: false,
        tabBarActiveTintColor: colors.accent,
        tabBarInactiveTintColor: colors.muted,
        tabBarStyle: {
          backgroundColor: colors.card,
          borderTopColor: colors.border,
          height: 68,
          paddingTop: 6,
        },
      }}>
      <Tabs.Screen
        name="index"
        options={{
          title: 'Harvest',
          tabBarIcon: ({ focused }) => <TabIcon glyph="🌾" label="Harvest" focused={focused} />,
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: 'Me',
          tabBarIcon: ({ focused }) => <TabIcon glyph="👤" label="Me" focused={focused} />,
        }}
      />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  tab: { alignItems: 'center', gap: 2, minWidth: 72 },
  glyph: { fontSize: 20, opacity: 0.55 },
  glyphOn: { opacity: 1 },
  label: { ...bodyStyle, fontSize: 12, fontWeight: '700', color: colors.muted },
  labelOn: { color: colors.accent },
});
