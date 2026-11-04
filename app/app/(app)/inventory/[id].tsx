import { useMutation, useQuery } from '@tanstack/react-query';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Alert } from 'react-native';

import { ApiError } from '@/src/api/errors';
import { getMe } from '@/src/api/farmers';
import { deleteInventory, getInventory, updateInventory } from '@/src/api/inventory';
import { listProduceTypes } from '@/src/api/lookups';
import type { Grade, Unit } from '@/src/api/types';
import { queryClient } from '@/src/auth/SessionProvider';
import { EmptyState } from '@/src/components/EmptyState';
import { ErrorBanner } from '@/src/components/ErrorBanner';
import { Screen } from '@/src/components/Screen';
import { fieldsFromItem, InventoryForm } from '@/src/features/inventory/InventoryForm';
import { kesToCents } from '@/src/lib/money';
import { colors } from '@/src/theme';
import {
  validateInventory,
  type InventoryFieldErrors,
  type InventoryFields,
} from '@/src/validation/inventory';
import { hasErrors } from '@/src/validation/register';

export default function InventoryItemScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const item = useQuery({
    queryKey: ['inventory', id],
    queryFn: () => getInventory(id),
    enabled: !!id,
  });
  const me = useQuery({ queryKey: ['farmers', 'me'], queryFn: getMe });
  const produceTypes = useQuery({ queryKey: ['produce-types'], queryFn: listProduceTypes });
  const [fields, setFields] = useState<InventoryFields | null>(null);
  const [errors, setErrors] = useState<InventoryFieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    if (item.data) setFields(fieldsFromItem(item.data));
  }, [item.data]);

  const update = useMutation({
    mutationFn: async () => {
      if (!fields || !id) throw new Error('Missing item');
      const nextErrors = validateInventory(fields);
      setErrors(nextErrors);
      if (hasErrors(nextErrors)) throw new Error('Please fix the highlighted fields');
      const cents = kesToCents(fields.asking_price_kes);
      if (cents === null) throw new Error('Price must be greater than zero');
      return updateInventory(id, {
        plot_id: fields.plot_id,
        produce_type_id: fields.produce_type_id,
        quantity: Number(fields.quantity),
        unit: fields.unit as Unit,
        grade: fields.grade as Grade,
        expected_harvest_date: fields.expected_harvest_date.trim(),
        asking_price_cents: cents,
      });
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['inventory'] });
      router.replace('/');
    },
    onError: (err) => {
      if (err instanceof ApiError && err.details) setErrors(err.details);
      setFormError(err instanceof Error ? err.message : 'Could not update item');
    },
  });

  const remove = useMutation({
    mutationFn: () => deleteInventory(id),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['inventory'] });
      router.replace('/');
    },
    onError: (err) => {
      setFormError(err instanceof Error ? err.message : 'Could not remove item');
    },
  });

  if (item.isLoading || !fields) {
    return (
      <Screen>
        <ActivityIndicator color={colors.accent} />
      </Screen>
    );
  }

  if (item.isError) {
    return (
      <Screen>
        <EmptyState
          title="Item not found"
          body={item.error instanceof Error ? item.error.message : undefined}
          actionLabel="Back"
          onAction={() => router.back()}
        />
      </Screen>
    );
  }

  const sold = item.data?.status === 'sold';

  return (
    <Screen scroll>
      <ErrorBanner message={formError} />
      <InventoryForm
        values={fields}
        errors={errors}
        plots={me.data?.plots ?? []}
        produceTypes={produceTypes.data ?? []}
        sold={sold}
        submitting={update.isPending || remove.isPending}
        submitLabel="Save changes"
        onChange={(patch) => setFields((current) => (current ? { ...current, ...patch } : current))}
        onSubmit={() => {
          if (update.isPending || sold) return;
          setFormError(null);
          update.mutate();
        }}
        onDelete={
          sold
            ? undefined
            : () => {
                Alert.alert('Remove this item?', 'This hides it from your inventory.', [
                  { text: 'Cancel', style: 'cancel' },
                  {
                    text: 'Remove',
                    style: 'destructive',
                    onPress: () => remove.mutate(),
                  },
                ]);
              }
        }
      />
    </Screen>
  );
}
