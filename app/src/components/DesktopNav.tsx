import { useQuery } from '@tanstack/react-query';
import { usePathname, useRouter } from 'expo-router';
import type { ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { getMe } from '../api/farmers';
import { useWideLayout } from '../layout/useWideLayout';
import { shortName } from '../lib/produce';
import { bodyStyle, colors, headingStyle, radius } from '../theme';
import { LogoMark } from './LogoMark';

function GridIcon({ on }: { on: boolean }) {
  const fill = on ? colors.onPrimary : colors.sidebarMuted;
  return (
    <View style={iconStyles.grid}>
      <View style={[iconStyles.cell, { backgroundColor: fill }]} />
      <View style={[iconStyles.cell, { backgroundColor: fill }]} />
      <View style={[iconStyles.cell, { backgroundColor: fill }]} />
      <View style={[iconStyles.cell, { backgroundColor: fill }]} />
    </View>
  );
}

function PersonIcon({ on }: { on: boolean }) {
  const fill = on ? colors.onPrimary : colors.sidebarMuted;
  return (
    <View style={iconStyles.person}>
      <View style={[iconStyles.head, { backgroundColor: fill }]} />
      <View style={[iconStyles.shoulders, { backgroundColor: fill }]} />
    </View>
  );
}

function PlusIcon({ on }: { on: boolean }) {
  const fill = on ? colors.onPrimary : colors.sidebarMuted;
  return (
    <View style={iconStyles.plusBox}>
      <View style={[iconStyles.plusH, { backgroundColor: fill }]} />
      <View style={[iconStyles.plusV, { backgroundColor: fill }]} />
    </View>
  );
}

export function AppChrome({ children }: { children: ReactNode }) {
  const wide = useWideLayout();
  const pathname = usePathname();
  const router = useRouter();
  const me = useQuery({ queryKey: ['farmers', 'me'], queryFn: getMe, enabled: wide });

  if (!wide) return <View style={styles.phone}>{children}</View>;

  const onAdd = pathname === '/inventory/new';
  const onHarvest = pathname === '/' || (pathname.startsWith('/inventory') && !onAdd);
  const onProfile = pathname === '/profile';
  const title =
    pathname === '/profile'
      ? 'Profile'
      : pathname === '/inventory/new'
        ? 'Add harvest'
        : pathname.startsWith('/inventory/')
          ? 'Harvest lot'
          : 'Overview';

  return (
    <View style={styles.shell}>
      <View style={styles.rail}>
        <View style={styles.railTop}>
          <LogoMark size={40} light />
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Harvest"
            onPress={() => router.push('/')}
            style={onHarvest ? styles.railBtnOn : styles.railBtn}>
            <GridIcon on={onHarvest} />
          </Pressable>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Add harvest"
            onPress={() => router.push('/inventory/new')}
            style={onAdd ? styles.railBtnOn : styles.railBtn}>
            <PlusIcon on={onAdd} />
          </Pressable>
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Profile"
          onPress={() => router.push('/profile')}
          style={onProfile ? styles.railBtnOn : styles.railBtn}>
          <PersonIcon on={onProfile} />
        </Pressable>
      </View>
      <View style={styles.main}>
        <View style={styles.top}>
          <Text style={styles.title}>{title}</Text>
          <Pressable accessibilityRole="button" onPress={() => router.push('/profile')} style={styles.user}>
            <View style={styles.avatar}>
              <Text style={styles.avatarText}>{(me.data?.full_name ?? 'F').slice(0, 1).toUpperCase()}</Text>
            </View>
            <Text style={styles.userName}>{me.data ? shortName(me.data.full_name) : 'Member'}</Text>
          </Pressable>
        </View>
        <View style={styles.body}>{children}</View>
      </View>
    </View>
  );
}

const iconStyles = StyleSheet.create({
  grid: { width: 18, height: 18, flexDirection: 'row', flexWrap: 'wrap', gap: 3 },
  cell: { width: 7, height: 7, borderRadius: 2 },
  person: { width: 18, height: 18, alignItems: 'center', justifyContent: 'flex-end' },
  head: { width: 7, height: 7, borderRadius: 4, marginBottom: 2 },
  shoulders: { width: 14, height: 7, borderTopLeftRadius: 7, borderTopRightRadius: 7 },
  plusBox: { width: 18, height: 18, alignItems: 'center', justifyContent: 'center' },
  plusH: {
    position: 'absolute',
    width: 12,
    height: 2,
    borderRadius: 1,
    backgroundColor: colors.sidebarMuted,
  },
  plusV: {
    position: 'absolute',
    width: 2,
    height: 12,
    borderRadius: 1,
    backgroundColor: colors.sidebarMuted,
  },
});

const styles = StyleSheet.create({
  phone: { flex: 1 },
  shell: { flex: 1, flexDirection: 'row', backgroundColor: colors.bg },
  rail: {
    width: 76,
    backgroundColor: colors.sidebar,
    paddingVertical: 18,
    paddingHorizontal: 14,
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  railTop: { alignItems: 'center', gap: 14 },
  railBtn: {
    width: 44,
    height: 44,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  railBtnOn: {
    width: 44,
    height: 44,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#2A2A2A',
  },
  main: { flex: 1 },
  top: {
    height: 72,
    backgroundColor: colors.card,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    paddingHorizontal: 32,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  title: { ...headingStyle, fontSize: 26, letterSpacing: -0.6 },
  user: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  avatar: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.mint,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: { ...headingStyle, fontSize: 14, color: colors.accent },
  userName: { ...bodyStyle, fontSize: 14, fontWeight: '600' },
  body: { flex: 1 },
});

/** @deprecated Use AppChrome. Kept so old imports keep typechecking during the swap. */
export const DesktopNav = AppChrome;
