import { StyleSheet, Text, View } from 'react-native';

import type { Grade, InventoryItem, Plot, ProduceType, Unit } from '../../api/types';
import { Field } from '../../components/Field';
import { PrimaryButton } from '../../components/PrimaryButton';
import { SelectField } from '../../components/SelectField';
import { todayIsoDate } from '../../layout/dates';
import { useWideLayout } from '../../layout/useWideLayout';
import { centsToKesInput } from '../../lib/money';
import { produceGlyph } from '../../lib/produce';
import { bodyStyle, colors, font, headingStyle, radius, shadow } from '../../theme';
import type { InventoryFieldErrors, InventoryFields } from '../../validation/inventory';

const UNITS: { id: Unit; name: string }[] = [
  { id: 'kg', name: 'kg' },
  { id: 'bag', name: 'bag' },
  { id: 'crate', name: 'crate' },
];

const GRADES: { id: Grade; name: string }[] = [
  { id: 'A', name: 'Grade A' },
  { id: 'B', name: 'Grade B' },
  { id: 'C', name: 'Grade C' },
];

type Props = {
  values: InventoryFields;
  errors: InventoryFieldErrors;
  plots: Plot[];
  produceTypes: ProduceType[];
  sold?: boolean;
  submitting?: boolean;
  submitLabel: string;
  onChange: (patch: Partial<InventoryFields>) => void;
  onSubmit: () => void;
  onDelete?: () => void;
};

export function emptyInventoryFields(plotId = ''): InventoryFields {
  return {
    plot_id: plotId,
    produce_type_id: '',
    quantity: '',
    unit: 'kg',
    grade: 'A',
    expected_harvest_date: todayIsoDate(),
    asking_price_kes: '',
  };
}

export function fieldsFromItem(item: InventoryItem): InventoryFields {
  return {
    plot_id: item.plot_id,
    produce_type_id: item.produce_type_id,
    quantity: String(item.quantity),
    unit: item.unit,
    grade: item.grade,
    expected_harvest_date: item.expected_harvest_date,
    asking_price_kes: centsToKesInput(item.asking_price_cents),
  };
}

export function InventoryForm({
  values,
  errors,
  plots,
  produceTypes,
  sold,
  submitting,
  submitLabel,
  onChange,
  onSubmit,
  onDelete,
}: Props) {
  const wide = useWideLayout();
  const readOnly = sold || submitting;
  const selectedProduce = produceTypes.find((type) => type.id === values.produce_type_id);

  return (
    <View style={wide ? styles.formWide : styles.form}>
      {sold ? (
        <View style={styles.soldNote}>
          <Text style={styles.soldTitle}>Sold — locked</Text>
          <Text style={styles.soldBody}>This item is sold and cannot be edited.</Text>
        </View>
      ) : null}

      {selectedProduce ? (
        <View style={styles.preview}>
          <Text style={styles.previewGlyph}>{produceGlyph(selectedProduce.name)}</Text>
          <Text style={styles.previewName}>{selectedProduce.name}</Text>
        </View>
      ) : null}

      <Text style={styles.section}>Crop</Text>
      <SelectField
        label="Plot"
        value={values.plot_id}
        options={plots.map((p) => ({ id: p.id, name: `${p.name} · ${p.ward_name}` }))}
        error={errors.plot_id}
        disabled={readOnly}
        onChange={(plot_id) => onChange({ plot_id })}
      />
      <SelectField
        label="Produce type"
        value={values.produce_type_id}
        options={produceTypes}
        error={errors.produce_type_id}
        disabled={readOnly}
        onChange={(produce_type_id) => onChange({ produce_type_id })}
      />
      <Field
        label="Quantity"
        value={values.quantity}
        onChangeText={(quantity) => onChange({ quantity })}
        keyboardType="decimal-pad"
        error={errors.quantity}
        editable={!readOnly}
      />
      <SelectField
        label="Unit"
        value={values.unit}
        options={UNITS}
        error={errors.unit}
        disabled={readOnly}
        onChange={(unit) => onChange({ unit })}
      />
      <SelectField
        label="Quality grade"
        value={values.grade}
        options={GRADES}
        error={errors.grade}
        disabled={readOnly}
        onChange={(grade) => onChange({ grade })}
      />

      <Text style={styles.section}>Market</Text>
      <Field
        label="Expected harvest date"
        kind="date"
        placeholder="YYYY-MM-DD"
        value={values.expected_harvest_date}
        onChangeText={(expected_harvest_date) => onChange({ expected_harvest_date })}
        error={errors.expected_harvest_date}
        editable={!readOnly}
      />
      <Field
        label="Asking price (KES per unit)"
        value={values.asking_price_kes}
        onChangeText={(asking_price_kes) => onChange({ asking_price_kes })}
        keyboardType="decimal-pad"
        error={errors.asking_price_kes}
        editable={!readOnly}
      />

      {!sold ? (
        <PrimaryButton label={submitLabel} onPress={onSubmit} loading={submitting} />
      ) : null}
      {onDelete && !sold ? (
        <PrimaryButton label="Remove item" variant="danger" onPress={onDelete} disabled={submitting} />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  form: { gap: 12, paddingBottom: 32 },
  formWide: {
    gap: 12,
    paddingBottom: 32,
    backgroundColor: colors.card,
    borderRadius: radius.xl,
    padding: 28,
    ...shadow,
  },
  section: {
    ...headingStyle,
    fontSize: 13,
    color: colors.accent,
    letterSpacing: 0.5,
    textTransform: 'uppercase',
    marginTop: 4,
  },
  soldNote: {
    backgroundColor: colors.goldSoft,
    borderRadius: radius.md,
    padding: 14,
    gap: 4,
  },
  soldTitle: { ...headingStyle, color: colors.warning, fontSize: font.body },
  soldBody: { ...bodyStyle, color: colors.warning, fontSize: font.body },
  preview: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: colors.primarySoft,
    borderRadius: radius.md,
    padding: 12,
  },
  previewGlyph: { fontSize: 28 },
  previewName: { ...headingStyle, fontSize: 18 },
});
