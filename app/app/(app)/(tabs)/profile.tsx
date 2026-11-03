import { useQuery } from '@tanstack/react-query';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';

import { getMe } from '@/src/api/farmers';
import { useSession } from '@/src/auth/SessionProvider';
import { EmptyState } from '@/src/components/EmptyState';
import { PrimaryButton } from '@/src/components/PrimaryButton';
import { Screen } from '@/src/components/Screen';
import { colors, font, radius } from '@/src/theme';

export default function ProfileScreen() {
  const { signOut } = useSession();
  const me = useQuery({ queryKey: ['farmers', 'me'], queryFn: getMe });

  if (me.isLoading) {
    return (
      <Screen>
        <ActivityIndicator color={colors.primary} />
      </Screen>
    );
  }

  if (me.isError || !me.data) {
    return (
      <Screen>
        <EmptyState
          title="Could not load profile"
          actionLabel="Retry"
          onAction={() => me.refetch()}
        />
      </Screen>
    );
  }

  const farmer = me.data;

  return (
    <Screen scroll>
      <Text style={styles.title}>{farmer.full_name}</Text>
      <Card label="National ID" value={farmer.national_id} />
      <Card label="Phone" value={farmer.phone} />
      <Card label="Status" value={farmer.status} />
      <Text style={styles.section}>Plots</Text>
      {farmer.plots.map((plot) => (
        <View key={plot.id} style={styles.card}>
          <Text style={styles.value}>{plot.name}</Text>
          <Text style={styles.muted}>
            {plot.county_name} · {plot.sub_county_name} · {plot.ward_name}
          </Text>
        </View>
      ))}
      <PrimaryButton
        label="Log out"
        variant="danger"
        onPress={() => signOut()}
      />
    </Screen>
  );
}

function Card({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.card}>
      <Text style={styles.label}>{label}</Text>
      <Text style={styles.value}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  title: { fontSize: 24, fontWeight: '800', color: colors.text },
  section: { fontSize: 16, fontWeight: '700', color: colors.text, marginTop: 8 },
  card: {
    backgroundColor: colors.card,
    borderRadius: radius,
    padding: 14,
    borderWidth: 1,
    borderColor: colors.border,
    gap: 4,
  },
  label: { color: colors.muted, fontSize: font.small, fontWeight: '600' },
  value: { color: colors.text, fontSize: font.body, fontWeight: '600' },
  muted: { color: colors.muted, fontSize: font.small },
});
