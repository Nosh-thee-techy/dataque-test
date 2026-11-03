import { validatePhone } from './phone';

export type RegisterFields = {
  full_name: string;
  national_id: string;
  phone: string;
  county_id: string;
  sub_county_id: string;
  ward_id: string;
  password: string;
};

export type FieldErrors = Partial<Record<keyof RegisterFields, string>>;

export function validateNationalId(value: string): string | undefined {
  const id = value.trim();
  if (!id) return 'National ID is required';
  if (!/^\d{7,8}$/.test(id)) return 'National ID must be 7 or 8 digits';
  return undefined;
}

export function validatePassword(value: string): string | undefined {
  if (!value) return 'Password is required';
  if (value.length < 8) return 'Password must be at least 8 characters';
  return undefined;
}

export function validateRegister(fields: RegisterFields): FieldErrors {
  const errors: FieldErrors = {};
  if (!fields.full_name.trim()) errors.full_name = 'Full name is required';
  const nationalId = validateNationalId(fields.national_id);
  if (nationalId) errors.national_id = nationalId;
  const phone = validatePhone(fields.phone);
  if (phone) errors.phone = phone;
  if (!fields.county_id) errors.county_id = 'Select a county';
  if (!fields.sub_county_id) errors.sub_county_id = 'Select a sub-county';
  if (!fields.ward_id) errors.ward_id = 'Select a ward';
  const password = validatePassword(fields.password);
  if (password) errors.password = password;
  return errors;
}

export function hasErrors(errors: object): boolean {
  return Object.keys(errors).length > 0;
}
