import { useQuery } from '@tanstack/react-query';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { getMe } from '@/src/api/farmers';
import { useSession } from '@/src/auth/SessionProvider';
import { EmptyState } from '@/src/components/EmptyState';
import { PrimaryButton } from '@/src/components/PrimaryButton';
import { Screen } from '@/src/components/Screen';
import { useWideLayout } from '@/src/layout/useWideLayout';
import { initials } from '@/src/lib/produce';
import { bodyStyle, colors, font, headingStyle, radius, shadow } from '@/src/theme';

export default function ProfileScreen() {
  const { signOut } = useSession();
  const wide = useWideLayout();
  const me = useQuery({ queryKey: ['farmers', 'me'], queryFn: getMe });

  if (me.isLoading) {
    return (
      <Screen>
        <ActivityIndicator color={colors.accent} />
      </Screen>
    );
  }

  if (me.isError || !me.data) {
    return (
      <Screen>
        <EmptyState title="Could not load profile" actionLabel="Retry" onAction={() => me.refetch()} />
      </Screen>
    );
  }

  const farmer = me.data;
  const member = (
    <View style={styles.member}>
      <View style={styles.avatar}>
        <Text style={styles.avatarText}>{initials(farmer.full_name)}</Text>
      </View>
      <Text style={styles.memberName}>{farmer.full_name}</Text>
      <Text style={styles.memberMeta}>Co-op member · {farmer.status}</Text>
    </View>
  );

  return (
    <Screen scroll>
      {wide ? null : <SafeAreaView edges={['top']}>{member}</SafeAreaView>}
      {wide ? (
        <View style={styles.wideRow}>
          <View style={styles.wideMember}>{member}</View>
          <View style={styles.wideDetails}>
            <InfoCard label="National ID" value={farmer.national_id} />
            <InfoCard label="Phone" value={farmer.phone} />
            <Text style={styles.section}>Plots</Text>
            {farmer.plots.map((plot) => (
              <View key={plot.id} style={styles.card}>
                <Text style={styles.value}>{plot.name}</Text>
                <Text style={styles.muted}>
                  {plot.county_name} · {plot.sub_county_name} · {plot.ward_name}
                </Text>
              </View>
            ))}
            <PrimaryButton label="Log out" variant="danger" onPress={() => signOut()} />
          </View>
        </View>
      ) : (
        <>
          <InfoCard label="National ID" value={farmer.national_id} />
          <InfoCard label="Phone" value={farmer.phone} />
          <Text style={styles.section}>Plots</Text>
          {farmer.plots.map((plot) => (
            <View key={plot.id} style={styles.card}>
              <Text style={styles.value}>{plot.name}</Text>
              <Text style={styles.muted}>
                {plot.county_name} · {plot.sub_county_name} · {plot.ward_name}
              </Text>
            </View>
          ))}
          <PrimaryButton label="Log out" variant="danger" onPress={() => signOut()} />
        </>
      )}
    </Screen>
  );
}

function InfoCard({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.card}>
      <Text style={styles.label}>{label}</Text>
      <Text style={styles.value}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  wideRow: { flexDirection: 'row', gap: 20, alignItems: 'flex-start' },
  wideMember: { width: 280 },
  wideDetails: { flex: 1, gap: 12 },
  member: {
    backgroundColor: colors.primary,
    borderRadius: radius.xl,
    padding: 24,
    gap: 8,
    marginBottom: 4,
  },
  avatar: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: 'rgba(255,255,255,0.12)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  avatarText: { ...headingStyle, color: colors.onPrimary, fontSize: 20 },
  memberName: { ...headingStyle, color: colors.onPrimary, fontSize: 24 },
  memberMeta: { ...bodyStyle, color: '#C5C9D1', fontSize: font.body, textTransform: 'capitalize' },
  section: { ...headingStyle, fontSize: 16, marginTop: 8 },
  card: {
    backgroundColor: colors.card,
    borderRadius: radius.lg,
    padding: 16,
    gap: 4,
    ...shadow,
  },
  label: { ...bodyStyle, color: colors.muted, fontSize: font.small, fontWeight: '700' },
  value: { ...bodyStyle, color: colors.text, fontSize: font.bodyLg, fontWeight: '700' },
  muted: { ...bodyStyle, color: colors.muted, fontSize: font.small },
});
