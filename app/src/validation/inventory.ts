import { kesToCents } from '../lib/money';
import type { Grade, Unit } from '../api/types';

const UNITS: Unit[] = ['kg', 'bag', 'crate'];
const GRADES: Grade[] = ['A', 'B', 'C'];
const DATE = /^\d{4}-\d{2}-\d{2}$/;

export type InventoryFields = {
  plot_id: string;
  produce_type_id: string;
  quantity: string;
  unit: string;
  grade: string;
  expected_harvest_date: string;
  asking_price_kes: string;
};

export type InventoryFieldErrors = Partial<Record<keyof InventoryFields, string>>;

export function validateQuantity(raw: string): string | undefined {
  if (!raw.trim()) return 'Quantity is required';
  const n = Number(raw);
  if (!Number.isFinite(n)) return 'Quantity must be a number';
  if (n <= 0) return 'Quantity must be greater than zero';
  return undefined;
}

export function validateHarvestDate(raw: string): string | undefined {
  const value = raw.trim();
  if (!value) return 'Harvest date is required';
  if (!DATE.test(value)) return 'Use YYYY-MM-DD';
  const date = new Date(`${value}T00:00:00`);
  if (Number.isNaN(date.getTime())) return 'Enter a valid date';
  return undefined;
}

export function validateInventory(fields: InventoryFields): InventoryFieldErrors {
  const errors: InventoryFieldErrors = {};
  if (!fields.plot_id) errors.plot_id = 'Select a plot';
  if (!fields.produce_type_id) errors.produce_type_id = 'Select produce';
  const quantity = validateQuantity(fields.quantity);
  if (quantity) errors.quantity = quantity;
  if (!UNITS.includes(fields.unit as Unit)) errors.unit = 'Unit must be kg, bag or crate';
  if (!GRADES.includes(fields.grade as Grade)) errors.grade = 'Grade must be A, B or C';
  const harvest = validateHarvestDate(fields.expected_harvest_date);
  if (harvest) errors.expected_harvest_date = harvest;
  if (kesToCents(fields.asking_price_kes) === null) {
    errors.asking_price_kes = 'Price must be greater than zero';
  }
  return errors;
}
