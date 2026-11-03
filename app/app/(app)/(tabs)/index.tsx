import { useInfiniteQuery, useQuery } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  RefreshControl,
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
import { formatKes } from '@/src/lib/money';
import { firstName, produceGlyph } from '@/src/lib/produce';
import { bodyStyle, colors, fabShadow, font, headingStyle, radius, shadow, tapSize } from '@/src/theme';

const PAGE_SIZE = 10;

export default function InventoryListScreen() {
  const router = useRouter();
  const [status, setStatus] = useState<InventoryStatus | ''>('');
  const [produceTypeId, setProduceTypeId] = useState('');

  const me = useQuery({ queryKey: ['farmers', 'me'], queryFn: getMe });
  const produceTypes = useQuery({ queryKey: ['produce-types'], queryFn: listProduceTypes });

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
  const greeting = me.data ? `Habari, ${firstName(me.data.full_name)}` : 'Your harvest';

  return (
    <View style={styles.screen}>
      <SafeAreaView edges={['top']} style={styles.header}>
        <BrandLockup />
        <Text style={styles.greeting}>{greeting}</Text>
        <View style={styles.summary}>
          <Text style={styles.summaryValue}>{total}</Text>
          <Text style={styles.summaryLabel}>{total === 1 ? 'lot on record' : 'lots on record'}</Text>
        </View>
      </SafeAreaView>

      <View style={styles.filters}>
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
              <ActivityIndicator color={colors.primary} style={{ marginTop: 40 }} />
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
              <ActivityIndicator color={colors.primary} style={{ marginVertical: 16 }} />
            ) : undefined
          }
          renderItem={({ item }) => (
            <InventoryRow item={item} onPress={() => router.push(`/inventory/${item.id}`)} />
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
            style={[styles.chip, selected && styles.chipOn]}>
            <Text style={[styles.chipText, selected && styles.chipTextOn]}>{option.name}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

function InventoryRow({ item, onPress }: { item: InventoryItem; onPress: () => void }) {
  const sold = item.status === 'sold';
  return (
    <Pressable onPress={onPress} style={[styles.card, sold && styles.cardSold]}>
      <View style={styles.glyphWrap}>
        <Text style={styles.glyph}>{produceGlyph(item.produce_type_name)}</Text>
      </View>
      <View style={styles.cardBody}>
        <View style={styles.cardTop}>
          <Text style={styles.produce}>{item.produce_type_name}</Text>
          <View style={[styles.badge, sold ? styles.soldBadge : styles.availableBadge]}>
            <Text style={[styles.badgeText, sold ? styles.soldText : styles.availableText]}>
              {item.status}
            </Text>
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
  summaryLabel: { ...bodyStyle, color: '#C5E8D0', fontSize: font.body },
  filters: { paddingHorizontal: 16, paddingTop: 8, gap: 8 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: {
    backgroundColor: colors.chip,
    borderRadius: radius.full,
    paddingHorizontal: 14,
    minHeight: 36,
    justifyContent: 'center',
  },
  chipOn: { backgroundColor: colors.primary },
  chipText: { ...bodyStyle, color: colors.text, fontSize: font.small, fontWeight: '700' },
  chipTextOn: { color: colors.onPrimary },
  list: { padding: 16, paddingBottom: 108, gap: 12 },
  emptyList: { flexGrow: 1, padding: 16 },
  card: {
    backgroundColor: colors.card,
    borderRadius: radius.lg,
    padding: 14,
    flexDirection: 'row',
    gap: 12,
    borderWidth: 1,
    borderColor: colors.border,
    borderLeftWidth: 4,
    borderLeftColor: colors.primary,
    ...shadow,
  },
  cardSold: { borderLeftColor: colors.gold },
  glyphWrap: {
    width: 56,
    height: 56,
    borderRadius: radius.md,
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  glyph: { fontSize: 28 },
  cardBody: { flex: 1, gap: 2 },
  cardTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  produce: { ...headingStyle, fontSize: font.bodyLg, flex: 1 },
  price: { ...headingStyle, fontSize: 20, color: colors.primary },
  meta: { ...bodyStyle, color: colors.muted, fontSize: font.small },
  badge: {
    borderRadius: radius.full,
    paddingHorizontal: 10,
    minHeight: 24,
    justifyContent: 'center',
  },
  availableBadge: { backgroundColor: colors.primarySoft },
  soldBadge: { backgroundColor: colors.goldSoft },
  badgeText: { fontSize: 11, fontWeight: '700', textTransform: 'capitalize' },
  availableText: { color: colors.primary },
  soldText: { color: colors.warning },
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
