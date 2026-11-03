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

import { listInventory } from '@/src/api/inventory';
import { listProduceTypes } from '@/src/api/lookups';
import type { InventoryItem, InventoryStatus } from '@/src/api/types';
import { EmptyState } from '@/src/components/EmptyState';
import { formatKes } from '@/src/lib/money';
import { colors, font, radius, tapSize } from '@/src/theme';

const PAGE_SIZE = 10;

export default function InventoryListScreen() {
  const router = useRouter();
  const [status, setStatus] = useState<InventoryStatus | ''>('');
  const [produceTypeId, setProduceTypeId] = useState('');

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

  return (
    <View style={styles.screen}>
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
        onPress={() => router.push('/inventory/new')}
        style={styles.fab}>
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
  return (
    <Pressable onPress={onPress} style={styles.card}>
      <View style={styles.cardTop}>
        <Text style={styles.produce}>{item.produce_type_name}</Text>
        <Text style={[styles.badge, item.status === 'sold' ? styles.sold : styles.available]}>
          {item.status}
        </Text>
      </View>
      <Text style={styles.meta}>
        {item.quantity} {item.unit} · Grade {item.grade} · {formatKes(item.asking_price_cents)}
      </Text>
      <Text style={styles.meta}>Harvest {item.expected_harvest_date}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  filters: { paddingHorizontal: 16, paddingTop: 8, gap: 8 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: {
    backgroundColor: colors.chip,
    borderRadius: 999,
    paddingHorizontal: 12,
    minHeight: 36,
    justifyContent: 'center',
  },
  chipOn: { backgroundColor: colors.primary },
  chipText: { color: colors.text, fontSize: font.small, fontWeight: '600' },
  chipTextOn: { color: '#fff' },
  list: { padding: 16, paddingBottom: 96, gap: 10 },
  emptyList: { flexGrow: 1, padding: 16 },
  card: {
    backgroundColor: colors.card,
    borderRadius: radius,
    padding: 14,
    gap: 4,
    borderWidth: 1,
    borderColor: colors.border,
  },
  cardTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  produce: { fontSize: font.body, fontWeight: '700', color: colors.text },
  meta: { color: colors.muted, fontSize: font.small },
  badge: { fontSize: 12, fontWeight: '700', textTransform: 'capitalize' },
  available: { color: colors.primary },
  sold: { color: colors.sold },
  fab: {
    position: 'absolute',
    right: 16,
    bottom: 16,
    backgroundColor: colors.primary,
    minHeight: tapSize,
    paddingHorizontal: 18,
    borderRadius: 999,
    justifyContent: 'center',
  },
  fabText: { color: '#fff', fontWeight: '700', fontSize: font.body },
});
