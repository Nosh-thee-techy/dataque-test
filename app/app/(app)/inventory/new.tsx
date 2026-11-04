import { useMutation, useQuery } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { useMemo, useState } from 'react';

import { getMe } from '@/src/api/farmers';
import { createInventory } from '@/src/api/inventory';
import { listProduceTypes } from '@/src/api/lookups';
import { ApiError } from '@/src/api/errors';
import { queryClient } from '@/src/auth/SessionProvider';
import { EmptyState } from '@/src/components/EmptyState';
import { ErrorBanner } from '@/src/components/ErrorBanner';
import { Screen } from '@/src/components/Screen';
import {
  emptyInventoryFields,
  InventoryForm,
} from '@/src/features/inventory/InventoryForm';
import { kesToCents } from '@/src/lib/money';
import { hasErrors } from '@/src/validation/register';
import {
  validateInventory,
  type InventoryFieldErrors,
  type InventoryFields,
} from '@/src/validation/inventory';
import type { Grade, Unit } from '@/src/api/types';

export default function NewInventoryScreen() {
  const router = useRouter();
  const me = useQuery({ queryKey: ['farmers', 'me'], queryFn: getMe });
  const produceTypes = useQuery({ queryKey: ['produce-types'], queryFn: listProduceTypes });
  const defaultPlot = me.data?.plots[0]?.id ?? '';
  const [fields, setFields] = useState<InventoryFields>(emptyInventoryFields(defaultPlot));
  const [errors, setErrors] = useState<InventoryFieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);

  const filled = useMemo(
    () => (fields.plot_id ? fields : { ...fields, plot_id: defaultPlot }),
    [fields, defaultPlot],
  );

  const mutation = useMutation({
    mutationFn: async () => {
      const nextErrors = validateInventory(filled);
      setErrors(nextErrors);
      if (hasErrors(nextErrors)) throw new Error('Please fix the highlighted fields');
      const cents = kesToCents(filled.asking_price_kes);
      if (cents === null) throw new Error('Price must be greater than zero');
      return createInventory({
        plot_id: filled.plot_id,
        produce_type_id: filled.produce_type_id,
        quantity: Number(filled.quantity),
        unit: filled.unit as Unit,
        grade: filled.grade as Grade,
        expected_harvest_date: filled.expected_harvest_date.trim(),
        asking_price_cents: cents,
      });
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['inventory'] });
      router.replace('/');
    },
    onError: (err) => {
      if (err instanceof ApiError && err.details) setErrors(err.details);
      setFormError(err instanceof Error ? err.message : 'Could not save item');
    },
  });

  if (me.isLoading) {
    return (
      <Screen>
        <EmptyState title="Loading your plots…" />
      </Screen>
    );
  }

  if (!me.data?.plots.length) {
    return (
      <Screen>
        <EmptyState
          title="No plot on file"
          body="Your account needs a plot before you can add harvest."
          actionLabel="Back"
          onAction={() => router.replace('/')}
        />
      </Screen>
    );
  }

  return (
    <Screen scroll>
      <ErrorBanner message={formError} />
      <InventoryForm
        values={filled}
        errors={errors}
        plots={me.data?.plots ?? []}
        produceTypes={produceTypes.data ?? []}
        submitting={mutation.isPending}
        submitLabel="Save item"
        onChange={(patch) => setFields((current) => ({ ...current, ...patch }))}
        onSubmit={() => {
          if (mutation.isPending) return;
          setFormError(null);
          mutation.mutate();
        }}
      />
    </Screen>
  );
}
