import { useQuery } from '@tanstack/react-query';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { getMe } from '@/src/api/farmers';
import { useSession } from '@/src/auth/SessionProvider';
import { EmptyState } from '@/src/components/EmptyState';
import { LogoMark } from '@/src/components/LogoMark';
import { PrimaryButton } from '@/src/components/PrimaryButton';
import { Screen } from '@/src/components/Screen';
import { initials } from '@/src/lib/produce';
import { bodyStyle, colors, font, headingStyle, radius, shadow } from '@/src/theme';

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
      <SafeAreaView edges={['top']}>
        <View style={styles.member}>
          <View style={styles.memberTop}>
            <View style={styles.avatar}>
              <Text style={styles.avatarText}>{initials(farmer.full_name)}</Text>
            </View>
            <LogoMark size={40} light />
          </View>
          <Text style={styles.memberName}>{farmer.full_name}</Text>
          <Text style={styles.memberMeta}>Co-op member · {farmer.status}</Text>
        </View>
      </SafeAreaView>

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
  member: {
    backgroundColor: colors.primary,
    borderRadius: radius.lg,
    padding: 20,
    gap: 8,
    marginBottom: 4,
  },
  memberTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  avatar: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: 'rgba(255,255,255,0.18)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: { ...headingStyle, color: colors.onPrimary, fontSize: 20 },
  memberName: { ...headingStyle, color: colors.onPrimary, fontSize: 24 },
  memberMeta: { ...bodyStyle, color: '#C5E8D0', fontSize: font.body, textTransform: 'capitalize' },
  section: { ...headingStyle, fontSize: 16, marginTop: 8 },
  card: {
    backgroundColor: colors.card,
    borderRadius: radius.lg,
    padding: 14,
    borderWidth: 1,
    borderColor: colors.border,
    gap: 4,
    ...shadow,
  },
  label: { ...bodyStyle, color: colors.muted, fontSize: font.small, fontWeight: '700' },
  value: { ...bodyStyle, color: colors.text, fontSize: font.bodyLg, fontWeight: '700' },
  muted: { ...bodyStyle, color: colors.muted, fontSize: font.small },
});
