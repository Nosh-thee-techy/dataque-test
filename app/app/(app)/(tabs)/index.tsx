import { useInfiniteQuery, useQuery } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { getMe } from '@/src/api/farmers';
import { listInventory } from '@/src/api/inventory';
import { listProduceTypes } from '@/src/api/lookups';
import type { InventoryItem, InventoryStatus } from '@/src/api/types';
import { BrandLockup } from '@/src/components/BrandLockup';
import { EmptyState } from '@/src/components/EmptyState';
import { PrimaryButton } from '@/src/components/PrimaryButton';
import { useWideLayout } from '@/src/layout/useWideLayout';
import { formatKes } from '@/src/lib/money';
import { firstName, produceGlyph } from '@/src/lib/produce';
import { bodyStyle, colors, fabShadow, font, headingStyle, radius, shadow, tapSize } from '@/src/theme';

const PAGE_SIZE = 10;

export default function InventoryListScreen() {
  const router = useRouter();
  const wide = useWideLayout();
  const [status, setStatus] = useState<InventoryStatus | ''>('');
  const [produceTypeId, setProduceTypeId] = useState('');

  const me = useQuery({ queryKey: ['farmers', 'me'], queryFn: getMe });
  const produceTypes = useQuery({ queryKey: ['produce-types'], queryFn: listProduceTypes });
  const availableCount = useQuery({
    queryKey: ['inventory', 'count', 'available'],
    queryFn: () => listInventory({ page: 1, page_size: 1, status: 'available' }),
  });
  const soldCount = useQuery({
    queryKey: ['inventory', 'count', 'sold'],
    queryFn: () => listInventory({ page: 1, page_size: 1, status: 'sold' }),
  });

  const inventory = useInfiniteQuery({
    queryKey: ['inventory', status, produceTypeId],
    initialPageParam: 1,
    queryFn: ({ pageParam }) =>
      listInventory({
        page: pageParam,
        page_size: PAGE_SIZE,
        status,
        produce_type_id: produceTypeId || undefined,
      }),
    getNextPageParam: (last) =>
      last.page * last.page_size < last.total ? last.page + 1 : undefined,
  });

  const items = useMemo(
    () => inventory.data?.pages.flatMap((page) => page.items) ?? [],
    [inventory.data],
  );
  const total = inventory.data?.pages[0]?.total ?? 0;
  const available = availableCount.data?.total ?? 0;
  const sold = soldCount.data?.total ?? 0;
  const lots = available + sold;
  const greeting = me.data ? `Habari, ${firstName(me.data.full_name)}` : 'Your harvest';
  const plots = me.data?.plots.length ?? 0;

  const filters = (
    <View style={wide ? styles.filtersWide : styles.filters}>
      <ChipRow
        options={[
          { id: '', name: 'All' },
          { id: 'available', name: 'Available' },
          { id: 'sold', name: 'Sold' },
        ]}
        value={status}
        onChange={(id) => setStatus(id as InventoryStatus | '')}
      />
      <ChipRow
        options={[{ id: '', name: 'All produce' }, ...(produceTypes.data ?? [])]}
        value={produceTypeId}
        onChange={setProduceTypeId}
      />
    </View>
  );

  if (wide) {
    return (
      <ScrollView style={styles.screen} contentContainerStyle={styles.desktopPad}>
        <View style={styles.statRow}>
          <View style={styles.heroCard}>
            <Text style={styles.cardKicker}>Harvest</Text>
            <Text style={styles.heroValue}>{lots}</Text>
            <Text style={styles.heroHint}>{lots === 1 ? 'lot on record' : 'lots on record'}</Text>
            {lots > 0 ? (
              <View style={styles.splitBar}>
                <View style={[styles.splitAvail, { flex: Math.max(available, 0.01) }]} />
                <View style={[styles.splitSold, { flex: Math.max(sold, 0.01) }]} />
              </View>
            ) : null}
          </View>
          <StatCard tone="mint" label="Available" value={String(available)} hint="Ready to sell" />
          <StatCard tone="lavender" label="Sold" value={String(sold)} hint="Locked lots" />
          <StatCard tone="gold" label="Plots" value={String(plots)} hint="On your membership" />
        </View>

        <View style={styles.deskBody}>
          <View style={styles.tableCard}>
            <View style={styles.tableHead}>
              <Text style={styles.tableTitle}>Your lots</Text>
              <Text style={styles.tableMeta}>{total} in this view</Text>
            </View>
            {filters}
            {inventory.isError ? (
              <EmptyState
                title="Could not load inventory"
                body={inventory.error instanceof Error ? inventory.error.message : 'Try again'}
                actionLabel="Retry"
                onAction={() => inventory.refetch()}
              />
            ) : inventory.isLoading ? (
              <ActivityIndicator color={colors.accent} style={{ marginVertical: 40 }} />
            ) : items.length === 0 ? (
              <EmptyState
                title="No inventory yet"
                body="Add what you have ready to sell."
                actionLabel="Add harvest"
                onAction={() => router.push('/inventory/new')}
              />
            ) : (
              <View>
                <View style={styles.cols}>
                  <Text style={[styles.colLabel, styles.colName]}>Produce</Text>
                  <Text style={[styles.colLabel, styles.colQty]}>Qty</Text>
                  <Text style={[styles.colLabel, styles.colGrade]}>Grade</Text>
                  <Text style={[styles.colLabel, styles.colPlot]}>Plot</Text>
                  <Text style={[styles.colLabel, styles.colPrice]}>Asking</Text>
                  <Text style={[styles.colLabel, styles.colStatus]}>Status</Text>
                </View>
                {items.map((item) => (
                  <InventoryRow
                    key={item.id}
                    item={item}
                    wide
                    onPress={() => router.push(`/inventory/${item.id}`)}
                  />
                ))}
                {inventory.hasNextPage ? (
                  <Pressable
                    onPress={() => inventory.fetchNextPage()}
                    style={styles.more}
                    disabled={inventory.isFetchingNextPage}>
                    <Text style={styles.moreText}>
                      {inventory.isFetchingNextPage ? 'Loading…' : 'Load more'}
                    </Text>
                  </Pressable>
                ) : null}
              </View>
            )}
          </View>

          <View style={styles.ctaCard}>
            <Text style={styles.ctaTitle}>Record a harvest</Text>
            <Text style={styles.ctaBody}>
              Add what is ready to sell. Sold lots stay locked so the record stays honest.
            </Text>
            <Pressable
              accessibilityRole="button"
              onPress={() => router.push('/inventory/new')}
              style={styles.ctaBtn}>
              <Text style={styles.ctaBtnText}>Add harvest</Text>
            </Pressable>
          </View>
        </View>
      </ScrollView>
    );
  }

  return (
    <View style={styles.screen}>
      <SafeAreaView edges={['top']} style={styles.header}>
        <BrandLockup />
        <Text style={styles.greeting}>{greeting}</Text>
        <View style={styles.summary}>
          <Text style={styles.summaryValue}>{lots}</Text>
          <Text style={styles.summaryLabel}>{lots === 1 ? 'lot on record' : 'lots on record'}</Text>
        </View>
      </SafeAreaView>

      {filters}

      {inventory.isError ? (
        <EmptyState
          title="Could not load inventory"
          body={inventory.error instanceof Error ? inventory.error.message : 'Try again'}
          actionLabel="Retry"
          onAction={() => inventory.refetch()}
        />
      ) : (
        <FlatList
          data={items}
          keyExtractor={(item) => item.id}
          contentContainerStyle={items.length === 0 ? styles.emptyList : styles.list}
          refreshControl={
            <RefreshControl
              refreshing={inventory.isRefetching && !inventory.isFetchingNextPage}
              onRefresh={() => {
                void inventory.refetch();
              }}
            />
          }
          onEndReached={() => {
            if (inventory.hasNextPage && !inventory.isFetchingNextPage) {
              inventory.fetchNextPage();
            }
          }}
          onEndReachedThreshold={0.4}
          ListEmptyComponent={
            inventory.isLoading ? (
              <ActivityIndicator color={colors.accent} style={{ marginTop: 40 }} />
            ) : (
              <EmptyState
                title="No inventory yet"
                body="Add what you have ready to sell."
                actionLabel="Add item"
                onAction={() => router.push('/inventory/new')}
              />
            )
          }
          ListFooterComponent={
            inventory.isFetchingNextPage ? (
              <ActivityIndicator color={colors.accent} style={{ marginVertical: 16 }} />
            ) : undefined
          }
          renderItem={({ item }) => (
            <InventoryRow item={item} wide={false} onPress={() => router.push(`/inventory/${item.id}`)} />
          )}
        />
      )}

      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Add item"
        onPress={() => router.push('/inventory/new')}
        style={styles.fab}>
        <Text style={styles.fabPlus}>+</Text>
        <Text style={styles.fabText}>Add item</Text>
      </Pressable>
    </View>
  );
}

function StatCard({
  label,
  value,
  hint,
  tone,
}: {
  label: string;
  value: string;
  hint: string;
  tone: 'mint' | 'lavender' | 'gold';
}) {
  const bg = tone === 'mint' ? colors.mint : tone === 'lavender' ? colors.lavender : colors.goldSoft;
  return (
    <View style={[styles.statCard, { backgroundColor: bg }]}>
      <Text style={styles.cardKicker}>{label}</Text>
      <Text style={styles.statValue}>{value}</Text>
      <Text style={styles.heroHint}>{hint}</Text>
    </View>
  );
}

function ChipRow({
  options,
  value,
  onChange,
}: {
  options: { id: string; name: string }[];
  value: string;
  onChange: (id: string) => void;
}) {
  return (
    <View style={styles.chips}>
      {options.map((option) => {
        const selected = option.id === value;
        return (
          <Pressable
            key={option.id || 'all'}
            onPress={() => onChange(option.id)}
            style={selected ? styles.chipOn : styles.chip}>
            <Text style={selected ? styles.chipTextOn : styles.chipText}>{option.name}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

function InventoryRow({
  item,
  onPress,
  wide,
}: {
  item: InventoryItem;
  onPress: () => void;
  wide: boolean;
}) {
  const sold = item.status === 'sold';
  if (wide) {
    return (
      <Pressable onPress={onPress} style={styles.tableRow}>
        <View style={[styles.colName, styles.produceCell]}>
          <View style={styles.glyphWrapSm}>
            <Text style={styles.glyphSm}>{produceGlyph(item.produce_type_name)}</Text>
          </View>
          <Text style={styles.produce}>{item.produce_type_name}</Text>
        </View>
        <Text style={[styles.cell, styles.colQty]}>
          {item.quantity} {item.unit}
        </Text>
        <Text style={[styles.cell, styles.colGrade]}>{item.grade}</Text>
        <Text style={[styles.cell, styles.colPlot]} numberOfLines={1}>
          {item.plot_name}
        </Text>
        <Text style={[styles.cell, styles.colPrice]}>{formatKes(item.asking_price_cents)}</Text>
        <View style={styles.colStatus}>
          <View style={sold ? styles.soldBadge : styles.availableBadge}>
            <Text style={sold ? styles.soldText : styles.availableText}>{item.status}</Text>
          </View>
        </View>
      </Pressable>
    );
  }

  return (
    <Pressable onPress={onPress} style={sold ? styles.cardSold : styles.card}>
      <View style={styles.glyphWrap}>
        <Text style={styles.glyph}>{produceGlyph(item.produce_type_name)}</Text>
      </View>
      <View style={styles.cardBody}>
        <View style={styles.cardTop}>
          <Text style={styles.produce}>{item.produce_type_name}</Text>
          <View style={sold ? styles.soldBadge : styles.availableBadge}>
            <Text style={sold ? styles.soldText : styles.availableText}>{item.status}</Text>
          </View>
        </View>
        <Text style={styles.price}>{formatKes(item.asking_price_cents)}</Text>
        <Text style={styles.meta}>
          {item.quantity} {item.unit} · Grade {item.grade} · {item.plot_name}
        </Text>
        <Text style={styles.meta}>Harvest {item.expected_harvest_date}</Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  desktopPad: { padding: 28, gap: 20, paddingBottom: 40 },
  header: {
    backgroundColor: colors.bg,
    paddingHorizontal: 20,
    paddingBottom: 8,
    gap: 12,
  },
  greeting: { ...headingStyle, fontSize: 26, letterSpacing: -0.4 },
  summary: {
    backgroundColor: colors.primary,
    borderRadius: radius.lg,
    paddingVertical: 12,
    paddingHorizontal: 16,
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 8,
  },
  summaryValue: { ...headingStyle, color: colors.onPrimary, fontSize: 28 },
  summaryLabel: { ...bodyStyle, color: '#C5C9D1', fontSize: font.body },
  statRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 16 },
  heroCard: {
    flexGrow: 1,
    flexBasis: 260,
    minWidth: 240,
    backgroundColor: colors.card,
    borderRadius: radius.xl,
    padding: 22,
    ...shadow,
  },
  statCard: {
    flexGrow: 1,
    flexBasis: 150,
    minWidth: 140,
    borderRadius: radius.xl,
    padding: 22,
  },
  cardKicker: {
    ...bodyStyle,
    fontSize: 13,
    fontWeight: '600',
    color: colors.muted,
    marginBottom: 10,
  },
  heroValue: { ...headingStyle, fontSize: 36, letterSpacing: -1 },
  statValue: { ...headingStyle, fontSize: 28, letterSpacing: -0.6 },
  heroHint: { ...bodyStyle, color: colors.muted, fontSize: 13, marginTop: 6 },
  splitBar: {
    marginTop: 18,
    height: 8,
    borderRadius: 99,
    overflow: 'hidden',
    flexDirection: 'row',
    backgroundColor: colors.sunken,
  },
  splitAvail: { backgroundColor: colors.accent },
  splitSold: { backgroundColor: '#C4B5FD' },
  deskBody: { flexDirection: 'row', flexWrap: 'wrap', gap: 16, alignItems: 'flex-start' },
  tableCard: {
    flexGrow: 1,
    flexBasis: 520,
    minWidth: 0,
    backgroundColor: colors.card,
    borderRadius: radius.xl,
    padding: 22,
    gap: 14,
    ...shadow,
  },
  tableHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' },
  tableTitle: { ...headingStyle, fontSize: 18 },
  tableMeta: { ...bodyStyle, color: colors.muted, fontSize: 13 },
  cols: { flexDirection: 'row', alignItems: 'center', paddingVertical: 8, paddingHorizontal: 8 },
  colLabel: { ...bodyStyle, fontSize: 12, fontWeight: '600', color: colors.muted },
  tableRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 8,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  produceCell: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  colName: { flex: 1.4 },
  colQty: { width: 88 },
  colGrade: { width: 64 },
  colPlot: { flex: 1 },
  colPrice: { width: 120 },
  colStatus: { width: 88, alignItems: 'flex-start' },
  cell: { ...bodyStyle, fontSize: 14, color: colors.text },
  more: { minHeight: 44, alignItems: 'center', justifyContent: 'center', marginTop: 8 },
  moreText: { ...bodyStyle, color: colors.accent, fontWeight: '700' },
  ctaCard: {
    width: 280,
    backgroundColor: colors.primary,
    borderRadius: radius.xl,
    padding: 24,
    gap: 12,
  },
  ctaTitle: { ...headingStyle, color: colors.onPrimary, fontSize: 22, lineHeight: 28 },
  ctaBody: { ...bodyStyle, color: '#C5C9D1', fontSize: 14, lineHeight: 22 },
  ctaBtn: {
    marginTop: 8,
    minHeight: 44,
    borderRadius: radius.full,
    backgroundColor: colors.onPrimary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ctaBtnText: { ...bodyStyle, color: colors.primary, fontWeight: '700' },
  filters: { paddingHorizontal: 16, paddingTop: 8, gap: 8 },
  filtersWide: { gap: 8 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: {
    backgroundColor: colors.chip,
    borderRadius: radius.full,
    paddingHorizontal: 14,
    minHeight: 36,
    justifyContent: 'center',
  },
  chipOn: {
    backgroundColor: colors.primary,
    borderRadius: radius.full,
    paddingHorizontal: 14,
    minHeight: 36,
    justifyContent: 'center',
  },
  chipText: { ...bodyStyle, color: colors.text, fontSize: font.small, fontWeight: '700' },
  chipTextOn: { ...bodyStyle, color: colors.onPrimary, fontSize: font.small, fontWeight: '700' },
  list: { padding: 16, paddingBottom: 108, gap: 12 },
  emptyList: { flexGrow: 1, padding: 16 },
  card: {
    backgroundColor: colors.card,
    borderRadius: radius.lg,
    padding: 14,
    flexDirection: 'row',
    gap: 12,
    ...shadow,
  },
  cardSold: {
    backgroundColor: colors.card,
    borderRadius: radius.lg,
    padding: 14,
    flexDirection: 'row',
    gap: 12,
    opacity: 0.92,
    ...shadow,
  },
  glyphWrap: {
    width: 56,
    height: 56,
    borderRadius: radius.md,
    backgroundColor: colors.mint,
    alignItems: 'center',
    justifyContent: 'center',
  },
  glyphWrapSm: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: colors.mint,
    alignItems: 'center',
    justifyContent: 'center',
  },
  glyph: { fontSize: 28 },
  glyphSm: { fontSize: 18 },
  cardBody: { flex: 1, gap: 2 },
  cardTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  produce: { ...headingStyle, fontSize: 16, flex: 1 },
  price: { ...headingStyle, fontSize: 20, color: colors.accent },
  meta: { ...bodyStyle, color: colors.muted, fontSize: font.small },
  availableBadge: {
    borderRadius: radius.full,
    paddingHorizontal: 10,
    minHeight: 24,
    justifyContent: 'center',
    backgroundColor: colors.mint,
  },
  soldBadge: {
    borderRadius: radius.full,
    paddingHorizontal: 10,
    minHeight: 24,
    justifyContent: 'center',
    backgroundColor: colors.goldSoft,
  },
  availableText: { fontSize: 11, fontWeight: '700', textTransform: 'capitalize', color: colors.accent },
  soldText: { fontSize: 11, fontWeight: '700', textTransform: 'capitalize', color: colors.warning },
  fab: {
    position: 'absolute',
    right: 16,
    bottom: 16,
    backgroundColor: colors.primary,
    minHeight: tapSize,
    paddingHorizontal: 18,
    borderRadius: radius.full,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    ...fabShadow,
  },
  fabPlus: { color: colors.onPrimary, fontSize: 22, fontWeight: '700', marginTop: -2 },
  fabText: { ...bodyStyle, color: colors.onPrimary, fontWeight: '700', fontSize: font.body },
});
